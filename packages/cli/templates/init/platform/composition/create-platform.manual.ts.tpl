{{#if tenancy.any}}
import { PolicyAccess, TenantBoundAuthorizer } from '@ddd-ts-kit/auth';
{{/if}}
{{#unless tenancy.any}}
import { PolicyAccess } from '@ddd-ts-kit/auth';
{{/unless}}
import type { DomainEventDispatcher, ExecutionScope } from '@ddd-ts-kit/kernel/application';
{{#if files.any}}
import { InMemoryFileStorage } from '@ddd-ts-kit/kernel/files';
{{/if}}
import {
  InMemoryDomainEventDispatcher,
{{#if errors.none}}
  NoopErrorReporter,
{{/if}}
  ScopedActorContext,
  dispatchingOnSave,
  reportAfterCommitFailures,
} from '@ddd-ts-kit/kernel/infrastructure';
import type { TracedApplication } from '@ddd-ts-kit/tracing';
import { accessPolicies } from '{{alias.platform}}/auth/authorization/access-policies{{alias.ext}}';
import { createAuthorizer } from '{{alias.platform}}/auth/authorization/create-authorizer{{alias.ext}}';
import { UseCaseProtection } from '{{alias.platform}}/auth/authorization/use-case-protection{{alias.ext}}';
import { createCommandBus } from '{{alias.platform}}/buses/create-command-bus{{alias.ext}}';
import { createQueryBus } from '{{alias.platform}}/buses/create-query-bus{{alias.ext}}';
{{#if files.any}}
import { layFoundations, type Foundations } from '{{alias.platform}}/composition/lay-foundations{{alias.ext}}';
{{/if}}
{{#unless files.any}}
import { layFoundations } from '{{alias.platform}}/composition/lay-foundations{{alias.ext}}';
{{/unless}}
import type { Platform } from '{{alias.platform}}/composition/platform{{alias.ext}}';
import type { PlatformOptions } from '{{alias.platform}}/composition/platform-options{{alias.ext}}';
import type { Persistence } from '{{alias.platform}}/database/persistence{{alias.ext}}';
{{#if persistence.hasDatabase}}
import { readModelTables } from '{{alias.platform}}/database/read-model-tables{{alias.ext}}';
{{/if}}
import { platformEvents } from '{{alias.platform}}/events/platform-events{{alias.ext}}';
{{#if files.any}}
import { createFiles, type Files } from '{{alias.platform}}/files/create-files{{alias.ext}}';
{{/if}}
import { createBackgroundWork } from '{{alias.platform}}/jobs/create-background-work{{alias.ext}}';
import { defaultPolicy } from '{{alias.platform}}/resilience/default-policy{{alias.ext}}';
import { defaultResilienceSettings } from '{{alias.platform}}/resilience/default-resilience-settings{{alias.ext}}';
import { ownPolicy } from '{{alias.platform}}/resilience/own-policy{{alias.ext}}';
import type { ResilienceSettings } from '{{alias.platform}}/resilience/resilience-settings{{alias.ext}}';

/**
 * The platform, assembled: the foundations, the domain events, the guard of the use cases, the
 * two buses, the event ports, the background work{{#if files.any}}, the files{{/if}} and what every adapter is wrapped in.
 * Replacing a provider (another broker, another clock) happens here and nowhere else.
 */
export function createPlatform(persistence: Persistence, options: PlatformOptions): Platform {
  const foundations = layFoundations(persistence, options);
{{#if audit.on}}
  const { traced, ...founded } = foundations;
  const onDecision = foundations.audit.decisions;
{{/if}}
{{#unless audit.on}}
  const { traced, decisions: onDecision, ...founded } = foundations;
{{/unless}}
  const { clock, logger, scope } = foundations;
  // A handler of the after-commit phase that fails is logged{{#if errors.sentry}} and reported{{/if}}: the command it follows is committed, and answers.
{{#if errors.none}}
  const afterCommitFailed = reportAfterCommitFailures({ reporter: new NoopErrorReporter(), logger, scope });
{{/if}}
{{#if errors.sentry}}
  const afterCommitFailed = reportAfterCommitFailures({ reporter: foundations.errors, logger, scope });
{{/if}}
  const domainEvents = traced.domainEvents(new InMemoryDomainEventDispatcher(afterCommitFailed));
{{#if tenancy.any}}
  // The model, and whatever stands in front of it, held to the tenants of the actor: the
  // repositories keep the rows to the tenant of the work, so its scope stays as it is.
  const authorizer = new TenantBoundAuthorizer({ model: createAuthorizer(), rowsConfinedBy: 'stores' });
{{/if}}
{{#unless tenancy.any}}
  const authorizer = createAuthorizer();
{{/unless}}
  const protection = new UseCaseProtection(authorizer, onDecision, scope);
  const adapter = adapterOf(options.resilience ?? defaultResilienceSettings, { traced, domainEvents, scope });
{{#if files.any}}
  const files = filesOf(options, foundations);
{{/if}}
  const commands = createCommandBus(foundations, { guard: protection.guard, persistence{{#if files.any}}, files{{/if}}{{#if cache.relaySignal}}, redis: options.redis{{/if}} });

  return {
    ...founded,
    ...platformEvents(persistence, options, foundations),
    // The queue, its worker and the runner of the process managers: a timeout is a command the runner sends on the bus.
    ...createBackgroundWork({ persistence, options, foundations, commands }),
    commands,
    queries: createQueryBus(foundations, protection.guard),
    domainEvents,
    persistence,
{{#if persistence.hasDatabase}}
    readModelTables: (contexts) => readModelTables(persistence, contexts),
{{/if}}
    access: new PolicyAccess({ authorizer, clock, scope, policies: accessPolicies, onDecision }),
    actors: new ScopedActorContext(scope, foundations.ids),
    adapter,
    selfGoverned: (instance, info) => adapter(ownPolicy()(instance, info), info),
    protection,
{{#if files.any}}
    files,
{{/if}}
  };
}
{{#if files.any}}

/** Where the content of files lives: the storage of `main.ts`; left out (the tools, the tests), the memory of the process. */
function filesOf(options: PlatformOptions, foundations: Foundations): Files {
{{#if errors.none}}
  return createFiles(options.files ?? new InMemoryFileStorage(), { ...foundations, errors: new NoopErrorReporter() });
{{/if}}
{{#if errors.sentry}}
  return createFiles(options.files ?? new InMemoryFileStorage(), foundations);
{{/if}}
}
{{/if}}

interface Outside {
  readonly traced: TracedApplication;
  readonly domainEvents: DomainEventDispatcher;
  readonly scope: ExecutionScope;
}

/**
 * Around every adapter, outermost first: its span, for a repository the dispatch of the domain
 * events of what it saves (handlers only save, and run in the execution context of the save), then the retries and the time limit of what
 * leaves the process.
 */
function adapterOf(settings: ResilienceSettings, { traced, domainEvents, scope }: Outside): Platform['adapter'] {
  const governed = defaultPolicy(settings);

  return (instance, info) => {
    const resilient = governed(instance, info);

    const saving =
      info.kind === 'repository'
        ? dispatchingOnSave(
            resilient,
            () => domainEvents,
            () => scope,
          )
        : resilient;

    return traced.binding(saving, { ...info, context: info.context ?? 'platform' });
  };
}
