import { installAspectRuntime } from '@ddd-ts-kit/aspects';
import { Access, Authenticator } from '@ddd-ts-kit/auth';
import { RelationTupleStore } from '@ddd-ts-kit/auth/rebac';
import {
  DeclaredEdges,
  contextModule,
  kernelModule,
  type Application as Container,
  type ContextModule,
  type JobsOptions,
} from '@ddd-ts-kit/di';
import { createApplication } from '@ddd-ts-kit/di/tsyringe';
import { OutboxPublisher } from '@ddd-ts-kit/events';
import { ErrorMapper, controllerRoutes, defineRoutes, type Route } from '@ddd-ts-kit/http';
import {
  Cache,
  Clock,
  CommandBus,
  ErrorReporter,
  EventBus,
  ExecutionScope,
  FileStorage,
  Logger,
  Metrics,
  QueryBus,
  RateLimiter,
  scopedPublisher,
  type IntegrationEventPublisher,
  type IntegrationEventSubscriber,
} from '@ddd-ts-kit/kernel/application';
import { InMemoryFileStorage } from '@ddd-ts-kit/kernel/files';
import { InMemoryTenantDirectory, PublishedCacheInvalidation } from '@ddd-ts-kit/kernel/infrastructure';
import { tracedPublisher } from '@ddd-ts-kit/tracing';
import { auditModule } from '@/platform/audit/audit.module';
import { SearchAuditEntriesController } from '@/platform/audit/search-audit-entries/search-audit-entries.controller';
import { authorization } from '@/platform/auth/authorization/authorization';
import { securitySchemes } from '@/platform/auth/authentication/security-schemes';
import { httpBoundary, type HttpBoundary } from '@/platform/auth/authentication/http-boundary';
import { relateSystemActors } from '@/platform/auth/relationships/relate-system-actors';
import { presentationOf, type Presentation } from '@/platform/http/presentation-of';
import { withForms } from '@/platform/http/with-forms';
import { createCommandBus } from '@/platform/buses/create-command-bus';
import { createQueryBus } from '@/platform/buses/create-query-bus';
import type { Persistence } from '@/platform/database/persistence';
import { fileRoutes } from '@/platform/files/file-routes';
import { filesModule } from '@/platform/files/files.module';
import { layFoundations, type Foundations } from '@/platform/composition/lay-foundations';
import { platformModule, type PlatformOptions } from '@/platform/composition/platform.module';
// ddd-ts-kit:imports
import * as identityDeclarations from '@/contexts/identity/identity.declarations';
import * as schedulingDeclarations from '@/contexts/scheduling/scheduling.declarations';
import * as notificationDeclarations from '@/contexts/notification/notification.declarations';
import * as analyticsDeclarations from '@/contexts/analytics/analytics.declarations';
// /ddd-ts-kit:imports

export interface ApplicationOptions extends PlatformOptions {
  /** Whether this process runs the scheduled jobs, and their settings; left out (the tools, the tests), no job runs by time. */
  readonly jobs?: JobsOptions;
  /** Where the content of files lives: the storage of `main.ts`; left out (the tools, the tests), the memory of the process. */
  readonly files?: FileStorage;
}

export interface Application {
  readonly routes: readonly Route[];
  /** Authenticates every request and runs it inside the execution scope. */
  readonly boundary: HttpBoundary;
  /** The routes that answer the signed links of a storage the application serves itself; mounted before any body parser. */
  readonly fileRoutes: readonly Route[];
  /** The provider integration events are delivered to. */
  readonly eventBus: IntegrationEventPublisher;
  /** Where another context, or a test, listens to what this application publishes. */
  readonly eventSubscriber: IntegrationEventSubscriber;
  readonly logger: Logger;
  readonly metrics: Metrics;
  /** What the HTTP server asks before anything else: on the Redis protocol server, or in the memory of the process without one. */
  readonly rateLimiter: RateLimiter;

  /** Whether what the application depends on answers: the readiness probe of the HTTP server. */
  ready(): Promise<boolean>;

  readonly container: Container;

  start(): Promise<void>;

  stop(): Promise<void>;
}

/** The contexts an application hosts: all of them here, one alone in `apps/<context>/main.ts`. */
export interface ContextSelection {
  readonly modules: readonly ContextModule[];
  /** The function routes of each context, given the two buses they call; controllers need no list. */
  readonly routes?: readonly ((commands: CommandBus, queries: QueryBus) => readonly Route[])[];
}

const everyContext: ContextSelection = {
  modules: [
    // ddd-ts-kit:contexts
    contextModule('identity', identityDeclarations),
    contextModule('scheduling', schedulingDeclarations),
    contextModule('notification', notificationDeclarations),
    contextModule('analytics', analyticsDeclarations),
    // /ddd-ts-kit:contexts
  ],
  routes: [
    // ddd-ts-kit:routes
    // /ddd-ts-kit:routes
  ],
};

/** Wires the bounded contexts on the kernel and the platform. Also used to generate the contracts and by the end-to-end tests. */
export function composeApplication(
  persistence: Persistence,
  options: ApplicationOptions,
  contexts: ContextSelection = everyContext,
): Application {
  const foundations = layFoundations(persistence, options);
  const guard = authorization(foundations.audit.decisions, options.authenticator);

  const container = createApplication({
    modules: [
      kernel(foundations, persistence, options),
      platformModule(persistence, options, contexts.modules),
      guard,
      auditModule(foundations.audit),
      filesModule(options.files ?? new InMemoryFileStorage()),
      ...contexts.modules,
    ],
    authorization: 'required',
    jobs: options.jobs ?? { start: false },
  });

  installAspectRuntime({
    logger: container.resolve(Logger),
    metrics: container.resolve(Metrics),
    cache: container.resolve(Cache),
    clock: container.resolve(Clock),
    scope: container.resolve(ExecutionScope),
  });

  return running({ container, foundations, options, contexts });
}

/**
 * The ports of the kernel on what this platform chose: one execution scope, one clock and one
 * generator for the buses, the logger and every adapter. The instrumentation observes the
 * application from outside (one span per use case, repository call, domain event, publication,
 * consumer and job), so what it must see is given here: a port rebound by a later module is
 * not wrapped.
 */
function kernel(foundations: Foundations, persistence: Persistence, options: ApplicationOptions): ContextModule {
  const { scope, clock, ids, logger, metrics } = foundations;
  const { bus } = options.events;

  return kernelModule({
    instrumentation: foundations.traced,
    clock,
    ids,
    executionScope: scope,
    logger,
    metrics,
    eventBus: bus,
    // Use cases publish to the outbox, in the transaction of their command; the relay of `main.ts` delivers to the provider.
    eventPublisher: scopedPublisher(new OutboxPublisher(persistence.outbox), scope),
    eventSubscriber: bus,
    // The purges of the outbox filed under the network of the work, as the answers are tagged (`cacheTags.perTenant`).
    cacheInvalidation: new PublishedCacheInvalidation({
      publisher: scopedPublisher(new OutboxPublisher(persistence.outbox), scope),
      ids,
      clock,
      scope,
      perTenant: true,
    }),
    // The buses and the jobs report through it, and `container.stop()` flushes it; left out (the tools, the tests), nothing is reported.
    ...(options.errors === undefined ? {} : { errorReporter: options.errors }),
    commandBus: (resolve) => createCommandBus(resolve, foundations, options),
    queryBus: (resolve) => createQueryBus(resolve, foundations),
    tenants: new InMemoryTenantDirectory(options.networks ?? []),
  });
}

/** What the application is assembled from, once the container is built. */
interface Composed {
  readonly container: Container;
  /** The audit sources, built before the container: the HTTP boundary writes the refusals of the guards to them. */
  readonly foundations: Foundations;
  readonly options: ApplicationOptions;
  readonly contexts: ContextSelection;
}

function running(composed: Composed): Application {
  const { container, options, contexts } = composed;
  const logger = container.resolve(Logger);
  // What the server answers in and which fields each caller sees: the forms and the contract are given the same.
  const presentation = presentationOf(container.resolve(Access), container.resolve(Clock));

  return {
    routes: withForms(routesOf(container, contexts), presentation),
    boundary: boundaryOf(composed, presentation),
    fileRoutes: fileRoutes(container.resolve(FileStorage)),
    // What the outbox relay delivers with: each publication continues the trace stored with its event.
    eventBus: tracedPublisher(container.resolve(EventBus)),
    // Behind a broker a listener has queues of its own, under its own name.
    eventSubscriber: options.events.forConsumer('observer'),
    logger,
    metrics: container.resolve(Metrics),
    rateLimiter: container.resolve(RateLimiter),
    ready: () => options.redis?.ready() ?? Promise.resolve(true),
    container,
    start: () =>
      relateSystemActors(container.resolve(RelationTupleStore))
        .then(() => container.start())
        .then(() => options.events.start()),
    // The jobs, the consumers, the event provider (`onStop` of the platform module), then the error reporter and, last, the logger: whatever logs has closed before its final flush.
    stop: () => container.stop(),
  };
}

/** The edge of every request: who calls, in which network, what is refused and how the answers are presented. */
function boundaryOf({ container, foundations, options }: Composed, presentation: Presentation): HttpBoundary {
  return httpBoundary({
    authenticator: container.resolve(Authenticator),
    executionScope: container.resolve(ExecutionScope),
    errorMapper: container.resolve(ErrorMapper),
    clock: container.resolve(Clock),
    logger: container.resolve(Logger),
    refusals: foundations.audit.refusals,
    errors: container.resolve(ErrorReporter),
    networks: options.networks,
    presentation,
  });
}

function routesOf(container: Container, contexts: ContextSelection): readonly Route[] {
  const commands = container.resolve(CommandBus);
  const queries = container.resolve(QueryBus);

  // Every route that is not public names these schemes in the contract.
  const security = Object.keys(securitySchemes);

  return defineRoutes(
    ...(contexts.routes ?? []).map((routes) => routes(commands, queries)),
    // The controllers the hosted contexts declare, each built from its constructor.
    controllerRoutes(container.resolve(DeclaredEdges).of('controller'), { resolve: container.resolve, security }),
    controllerRoutes([new SearchAuditEntriesController(queries)], { security }),
  );
}
