import type { Stack as ArchitectureStack, ValidationStack } from '@ddd-ts-kit/architecture';

export const HTTP_STACKS = ['express', 'fastify', 'hono', 'nest', 'none'] as const;
export const DI_STACKS = ['tsyringe', 'inversify', 'awilix', 'nest', 'manual'] as const;
export const EVENT_STACKS = ['in-memory', 'outbox', 'custom'] as const;
export const ORM_STACKS = ['drizzle', 'knex', 'prisma', 'typeorm', 'custom', 'none'] as const;
export const DATABASE_STACKS = ['postgres', 'mysql', 'sqlite', 'mongodb', 'none'] as const;
export const TEST_STACKS = ['vitest', 'jest'] as const;
export const DOCS_UIS = ['swagger', 'scalar', 'redoc', 'none'] as const;
export const CI_PLATFORMS = ['github', 'gitlab', 'both', 'none'] as const;
export const AUTHN_STACKS = ['jwt', 'keycloak', 'passport', 'none'] as const;
export const AUTHZ_STACKS = ['rbac', 'abac', 'rebac', 'custom'] as const;
export const BROKER_STACKS = ['none', 'rabbitmq', 'kafka', 'nats', 'redis', 'custom'] as const;
export const ROUTE_FORMS = ['controllers', 'functions', 'nest'] as const;
export const REPRESENTATION_MODES = ['negotiated', 'json'] as const;
export const FORM_MODES = ['on', 'off'] as const;
export const VALUE_OBJECT_FORMS = ['throwing', 'result'] as const;
export const CACHE_STACKS = ['none', 'redis'] as const;
export const HTTP_CACHE_STACKS = ['none', 'varnish'] as const;
export const RPC_STACKS = ['none', 'orpc', 'trpc'] as const;
export const STORAGE_STACKS = ['none', 'local', 's3'] as const;
export const SEARCH_STACKS = ['none', 'opensearch'] as const;
export const AUDIT_MODES = ['on', 'off'] as const;
export const EVENT_SOURCING_MODES = ['on', 'off'] as const;
export const PRIVACY_MODES = ['on', 'off'] as const;
export const ERROR_REPORTERS = ['none', 'sentry'] as const;
export const LOGGERS = ['stdout', 'pino', 'winston'] as const;
export const PACKAGE_MANAGERS = ['npm', 'pnpm'] as const;
export const QUEUE_STORES = ['memory', 'database', 'redis'] as const;
/** The ORMs whose package ships a job store and a process store sharing the transaction of the command. */
export const QUEUE_ORMS: readonly string[] = ['knex', 'drizzle', 'prisma', 'typeorm'];
export const TENANCY_STRATEGIES = [
  'none',
  'shared-table',
  'row-level-security',
  'schema-per-tenant',
  'database-per-tenant',
] as const;

export type OrmStack = (typeof ORM_STACKS)[number];

/** Every choice of `stack`: what the rules read (`@ddd-ts-kit/architecture`), and what the generators write from. */
export interface Stack extends ArchitectureStack {
  readonly http: (typeof HTTP_STACKS)[number];
  readonly validation: ValidationStack;
  readonly di: (typeof DI_STACKS)[number];
  readonly events: (typeof EVENT_STACKS)[number];
  readonly orm: OrmStack;
  readonly database: (typeof DATABASE_STACKS)[number];
  readonly tests: (typeof TEST_STACKS)[number];
  /** The interactive page served next to the OpenAPI contract. */
  readonly docsUi: (typeof DOCS_UIS)[number];
  /** The platform whose pipeline files `init` installed. */
  readonly ci: (typeof CI_PLATFORMS)[number];
  /** How the caller is identified at the boundary. */
  readonly authn: (typeof AUTHN_STACKS)[number];
  /** The authorization model behind the `Authorizer` port. */
  readonly authz: (typeof AUTHZ_STACKS)[number];
  /** Where the outbox relay publishes: `none` is the in-memory bus of the same process. */
  readonly broker: (typeof BROKER_STACKS)[number];
  /** What backs the kernel `Cache` port, the relay signal, the rate limiter and the lock of the jobs: the process itself, or a Redis protocol server. */
  readonly cache: (typeof CACHE_STACKS)[number];
  /**
   * The shared HTTP cache in front of the API: `none`, or `varnish`, a service of the compose
   * file with its VCL, the answers tagged in `xkey` and the purge requests of the outbox handed to
   * `VarnishCachePurger`. A config that says nothing was written before the choice existed: `none`.
   */
  readonly httpCache: (typeof HTTP_CACHE_STACKS)[number];
  /**
   * A second door to the same routes for a TypeScript client: `orpc` serves them as oRPC
   * procedures under `/rpc` (`orpcRouter` of `@ddd-ts-kit/http/orpc`), and `ddd-ts-kit sdk` gives
   * each client the oRPC contract of its document; `trpc` serves them as tRPC procedures under
   * `/trpc` (`trpcRouter` of `@ddd-ts-kit/http/trpc`), and `ddd-ts-kit sdk` gives each client the
   * type of their router. A config that says nothing was written before the choice existed: `none`.
   */
  readonly rpc: (typeof RPC_STACKS)[number];
  /**
   * Where the content of files lives, never in the database: `local`, a directory in development
   * and the memory in the tests; `s3`, a bucket of any provider of the S3 protocol (MinIO in the
   * compose stack); `none`, no file storage wired. A config that says nothing was written before
   * the choice existed: it is `none`.
   */
  readonly storage: (typeof STORAGE_STACKS)[number];
  /**
   * Where the read models a context keeps for search live, besides the database: `opensearch`,
   * `src/platform/search/` hands every context `SearchIndexes`, the options of an
   * `OpenSearchReadModelStore` with the node of `OPENSEARCH_URL` and the tenancy of the project
   * set, and provisions the index of each store built from it (OpenSearch in the compose stack);
   * `none`, nothing wired. A config that says nothing was written before the choice existed: `none`.
   */
  readonly search: (typeof SEARCH_STACKS)[number];
  /** Whether the audit trail is wired: decisions, commands and integration events, recorded from outside the use cases. */
  readonly audit: (typeof AUDIT_MODES)[number];
  /**
   * Whether the event store is wired: `on`, the tables of the `event_store` schema, `Persistence.eventSourcing`
   * and `src/platform/event-sourcing/`, which binds the stores, the keys of the data subjects and the cipher
   * of the stored events, for the aggregates `generate aggregate --event-sourced` writes; `off`, none of it,
   * and the generator refuses an event-sourced aggregate. A config that says nothing was written before the
   * choice existed: it is `off`.
   */
  readonly eventSourcing: (typeof EVENT_SOURCING_MODES)[number];
  /**
   * Whether the platform answers the requests of a data subject: `on`, `src/platform/privacy/` with the lists
   * of the copies and of the exports each context declares, and the scripts `privacy:erase` and
   * `privacy:export`; `off`, none of it. A config that says nothing was written before the choice existed:
   * it is `off`.
   */
  readonly privacy: (typeof PRIVACY_MODES)[number];
  /** Where unexpected errors are reported: nowhere, or a Sentry protocol server (Sentry, GlitchTip). */
  readonly errors: (typeof ERROR_REPORTERS)[number];
  /** What implements the kernel `Logger` port: JSON lines on the standard output, pino or winston. */
  readonly logger: (typeof LOGGERS)[number];
  /**
   * How a route is written: `controllers`, one class per route decorated with `@Controller`,
   * under a folder of its own with its schemas, behind the guards of its `@RouteGroup`;
   * `functions`, one `defineRoute` function per route, listed in `<context>.routes.ts`; `nest`, with
   * `--http nest` and class-validator, a controller of Nest (`@Controller`, `@Post`, `@Body`) whose
   * method carries `@KitRoute`, built by Nest's container with the buses it injects and served by
   * the pipeline of the kit. A config that says nothing was written when every route was a
   * function: it is `functions`, and every form runs in any.
   */
  readonly routes: (typeof ROUTE_FORMS)[number];
  /**
   * What a route answers in: `negotiated`, the media type the `Accept` header prefers among JSON
   * and what the route declares in `produces` (XML, CSV), with the restricted fields of a schema
   * decided for each caller; `json`, JSON whatever the request accepts. A config that says
   * nothing was written before the choice existed: it is `json`.
   */
  readonly representations: (typeof REPRESENTATION_MODES)[number];
  /**
   * Whether a route that declares `form` is served as a form at `GET /forms/<operationId>`. A
   * config that says nothing was written before forms existed: it is `off`.
   */
  readonly forms: (typeof FORM_MODES)[number];
  /**
   * How the factory of a value object refuses: `throwing`, `create` returns the value object or
   * throws the refusal built by the static factory of its concept, as the rest of the domain
   * refuses; `result`, `create` returns a `Result` of the kernel that the caller unwraps. A config
   * that says nothing was written when every value object returned a `Result`: it is `result`.
   */
  readonly valueObjects: (typeof VALUE_OBJECT_FORMS)[number];
  /**
   * What installs the dependencies and runs the scripts: every command the CLI writes (scripts,
   * pipelines, hooks, Dockerfile, guidance) is in its dialect. A config that says nothing was
   * written before the choice existed: it is npm.
   */
  readonly packageManager: (typeof PACKAGE_MANAGERS)[number];
  /**
   * How the data of one tenant is kept from the others: `none`, one customer; `shared-table`, a
   * `tenant_id` column that every repository confines its statements to through the helpers of
   * the ORM package (`tenancy/scoped-statement` holds it). `row-level-security`,
   * `schema-per-tenant` and `database-per-tenant` are offered by the persistence packages and
   * read here, but `init` does not generate them yet. A config that says nothing was written
   * before the choice existed: it is `none`.
   */
  readonly tenancy: (typeof TENANCY_STRATEGIES)[number];
  /**
   * Where the background jobs and the instances of the process managers are kept: `database`,
   * the tables of the ORM package (Knex, Drizzle), written in the transaction of the command;
   * `redis`, `RedisJobStore` on the server of the cache, written once the command committed, the
   * process instances staying in the database or the memory; `memory`, in the process, which no
   * worker of another process sees. A config that says nothing was written before background jobs
   * existed: it is `memory`, the default of the kernel module.
   */
  readonly queue: (typeof QUEUE_STORES)[number];
}
