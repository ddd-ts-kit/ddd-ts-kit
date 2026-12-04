import {
  CommandBus,
  DomainEventDispatcher,
  ErrorReporter,
  JobScheduler,
  Logger,
  QueryBus,
  type MessageInfo,
} from '@ddd-ts-kit/kernel/application';
import { describeToken, type BindingAspect, type Token } from '@ddd-ts-kit/kernel/declarations';
import { QueueWorker } from '@ddd-ts-kit/scheduling';
import { DeclaredPolicies } from '../authorization/declared-policies';
import { declarationsOf } from '../authorization/declarations-of';
import { passEveryMessage } from '../authorization/pass-every-message';
import { UseCaseDeclarations } from '../authorization/use-case-declarations';
import { UseCaseGuard } from '../authorization/use-case-guard';
import { cycleError } from '../checks/cycle-error';
import { DeclaredEdges } from '../declared/declared-edges';
import { edgesOf } from '../declared/edges-of';
import { describeWiring } from '../description/describe-wiring';
import type { WiringDescription } from '../description/wiring-description';
import { WiringError } from '../errors/wiring-error';
import type { EffectiveJob } from '../jobs/effective-job';
import type { ContextModule } from '../module/context-module';
import { sameToken } from '../token/same-token';
import { TokenSet } from '../token/token-set';
import type { AnyMessageHandler } from '../wiring/any-message-handler';
import type { Binding } from '../wiring/binding';
import type { MessageHandling } from '../wiring/message-handling';
import type { Resolve } from '../wiring/resolve';
import type { Wiring } from '../wiring/wiring';
import type { ApplicationOptions } from './application-options';
import type { Application } from './application';
import { BackgroundJobLifecycle } from './background-job-lifecycle';
import type { BindingInfo } from './binding-info';
import type { Container } from './container';
import { ConsumerSubscriptions } from './consumer-subscriptions';
import { isHandlerRegistry } from './is-handler-registry';
import { JobLifecycle } from './job-lifecycle';
import { withBindingAspects } from './with-binding-aspects';

const ERROR_FLUSH_TIMEOUT_MS = 2_000;

const BUS_OF: Readonly<Record<MessageInfo['kind'], Token<unknown>>> = {
  command: CommandBus,
  query: QueryBus,
};

export class ContainerApplication<Native = unknown> implements Application<Native> {
  readonly container: Native;

  private readonly overridden = new TokenSet();

  // Tokens under construction: a factory asking for one of them is a cycle that the
  // static check cannot see, since factories do not declare their dependencies.
  private readonly resolving: Token<unknown>[] = [];

  private readonly started: ContextModule[] = [];

  private readonly consumerSubscriptions: ConsumerSubscriptions;

  private readonly jobLifecycle: JobLifecycle;

  private readonly backgroundJobLifecycle: BackgroundJobLifecycle;

  constructor(
    private readonly bindings: Container<Native>,
    private readonly wiring: Wiring,
    private readonly options: ApplicationOptions,
    effectiveJobs: readonly EffectiveJob[],
  ) {
    this.container = bindings.native;

    const ports = { resolve: this.resolve, isBound: (target: Token<unknown>) => this.isBound(target) };

    this.consumerSubscriptions = new ConsumerSubscriptions(wiring.consumptions, ports);
    this.jobLifecycle = new JobLifecycle(effectiveJobs, ports, options.jobs?.start !== false);

    this.backgroundJobLifecycle = new BackgroundJobLifecycle(
      wiring.backgroundJobs,
      ports,
      options.jobs?.start !== false,
    );

    // Registered first: a module binding or an override of the guard comes later and wins.
    this.provide(UseCaseGuard, passEveryMessage);
    this.provide(UseCaseDeclarations, { list: declarationsOf(wiring) });
    this.provide(DeclaredPolicies, { list: wiring.policies });
    this.provide(DeclaredEdges, edgesOf(wiring));

    for (const binding of wiring.bindings.values()) {
      this.register(binding);
    }

    for (const [target, value] of options.overrides ?? []) {
      this.registerValue(target, value);
    }

    this.registerHandlers('command');
    this.registerHandlers('query');
    this.attachDomainEventHandlers();
    this.jobLifecycle.register();
    this.backgroundJobLifecycle.register();
  }

  // Arrow properties, here and below: callers destructure them and pass them around.
  readonly resolve: Resolve = <T>(target: Token<T>): T => {
    if (!this.isBound(target)) {
      throw this.unboundError(target);
    }

    const loopStart = this.resolving.findIndex((step) => sameToken(step, target));

    if (loopStart !== -1) {
      throw cycleError([...this.resolving.slice(loopStart), target]);
    }

    this.resolving.push(target);

    try {
      return this.bindings.resolve(target);
    } finally {
      this.resolving.pop();
    }
  };

  /** The jobs come after the consumers: a job sends commands whose events must find their handlers subscribed. Background jobs come last. */
  readonly start = async (): Promise<void> => {
    for (const module of this.options.modules) {
      if (this.started.includes(module)) {
        continue;
      }

      // Recorded first: a module whose start failed half-way still gets its onStop.
      this.started.push(module);
      await module.onStart?.({ resolve: this.resolve });
    }

    this.consumerSubscriptions.subscribe();
    await this.jobLifecycle.start();
    await this.backgroundJobLifecycle.start();
  };

  /**
   * The jobs go first: the runs in progress end, or are aborted, while everything they use is
   * still up. The error reporter is flushed once everything stopped, so what failed while
   * stopping is sent too; the logger last of all, after the last entry anything wrote.
   */
  readonly stop = async (): Promise<void> => {
    const failures = [
      ...(await this.jobLifecycle.stop()),
      ...(await this.backgroundJobLifecycle.stop()),
      ...this.consumerSubscriptions.unsubscribe(),
      ...(await this.stopModules()),
    ];

    await this.flushErrorReports();
    await this.flushLogs();

    if (failures.length > 0) {
      throw new AggregateError(failures, `${failures.length} module(s) failed to stop`);
    }
  };

  readonly describe = (): WiringDescription => describeWiring(this.wiring, this.overridden, this.jobLifecycle.jobs);

  replace(target: Token<unknown>, value: unknown): void {
    this.registerValue(target, value);

    if (sameToken(target, CommandBus)) {
      this.registerHandlers('command');
    }

    if (sameToken(target, QueryBus)) {
      this.registerHandlers('query');
    }

    if (sameToken(target, DomainEventDispatcher)) {
      this.attachDomainEventHandlers();
    }

    if (sameToken(target, JobScheduler)) {
      this.jobLifecycle.register();
    }

    if (sameToken(target, QueueWorker)) {
      this.backgroundJobLifecycle.register();
    }
  }

  private isBound(target: Token<unknown>): boolean {
    return this.bindings.isBound(target);
  }

  private unboundError(target: Token<unknown>): WiringError {
    const requester = this.resolving.at(-1);
    const asked = requester === undefined ? '' : `, required by "${describeToken(requester)}"`;

    return new WiringError('UNBOUND_TOKEN', `No module binds "${describeToken(target)}"${asked}.`);
  }

  private provide<T>(target: Token<T>, value: T): void {
    this.bindings.bindValue(target, value);
  }

  private register(binding: Binding): void {
    const info: BindingInfo = {
      token: binding.token,
      context: binding.module,
      ...(binding.kind === undefined ? {} : { kind: binding.kind }),
    };

    const { decorate } = this.options;

    const create = (): unknown => {
      const instance = withBindingAspects(binding.create(this.resolve), binding, this.aspectsAround(binding));

      return decorate === undefined ? instance : decorate(instance, info);
    };

    this.bindings.bindFactory(binding.token, create, binding.lifetime);
  }

  private aspectsAround({ kind }: Binding): BindingAspect[] {
    if (kind === undefined) {
      return [];
    }

    return this.wiring.kindAspects
      .filter((around) => around.kinds.includes(kind))
      .map((around) => around.aspect(this.resolve));
  }

  private registerValue(target: Token<unknown>, value: unknown): void {
    // The most recent binding of a token wins, in every container.
    this.provide(target, value);
    this.overridden.add(target);
  }

  private registerHandlers(kind: MessageInfo['kind']): void {
    const handlings = this.wiring.handlings.filter((handling) => handling.kind === kind);

    if (handlings.length === 0) {
      return;
    }

    const bus = this.resolve(BUS_OF[kind]);

    if (!isHandlerRegistry(bus)) {
      throw new WiringError(
        'BUS_WITHOUT_REGISTER',
        `"${describeToken(BUS_OF[kind])}" has no register(type, handler) method, so the ${handlings.length} ${kind} handler(s) declared by the modules cannot be attached to it. Bind an in-process bus, or register the handlers where the bus runs.`,
      );
    }

    for (const handling of handlings) {
      bus.register(handling.message, this.lazily(handling), { context: handling.module });
    }
  }

  // Async so that a handler failing to be built rejects the execution instead of throwing
  // through the bus middlewares synchronously.
  private lazily(handling: MessageHandling): AnyMessageHandler {
    return { execute: async (message) => this.resolve(handling.handler).execute(message) };
  }

  private attachDomainEventHandlers(): void {
    const { domainEventHandlers } = this.wiring;

    if (domainEventHandlers.length === 0) {
      return;
    }

    const dispatcher = this.resolve(DomainEventDispatcher);

    for (const handling of domainEventHandlers) {
      handling.attach(this.resolve, dispatcher);
    }
  }

  private async stopModules(): Promise<unknown[]> {
    const failures: unknown[] = [];

    for (const module of this.started.splice(0).reverse()) {
      try {
        await module.onStop?.({ resolve: this.resolve });
      } catch (error) {
        failures.push(error);
      }
    }

    return failures;
  }

  /** Left alone, unbuilt, in an application without the kernel module. A reporter that cannot send keeps the stop going. */
  private async flushErrorReports(): Promise<void> {
    if (!this.isBound(ErrorReporter)) {
      return;
    }

    try {
      await this.resolve(ErrorReporter).flush(ERROR_FLUSH_TIMEOUT_MS);
    } catch {
      return;
    }
  }

  /** A logger that cannot be built or flushed keeps the stop going. */
  private async flushLogs(): Promise<void> {
    if (!this.isBound(Logger)) {
      return;
    }

    try {
      await this.resolve(Logger).flush();
    } catch {
      return;
    }
  }
}
