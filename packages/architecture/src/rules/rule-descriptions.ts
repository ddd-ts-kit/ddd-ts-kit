/**
 * What each rule the ESLint plugin holds says in one sentence, under its id of the architecture
 * reference (docs/ARCHITECTURE.md, section 3), whose words these are. `ddd-ts-kit rules` and
 * `explain` print it, the ESLint rule carries it in its `meta.docs`: one text, whichever analyzer
 * a reader meets first. The sentence states the rule, not the part of it one analyzer reads.
 */
export const RULE_DESCRIPTIONS = {
  'layer/domain-purity':
    'domain/ imports only its own domain/, the shared kernel and the allowed kernel packages, never their entries for an outer layer: no framework, ORM, validation library or Node built-in.',
  'layer/application-inward':
    'application/ imports domain/, application/, published languages and the allowed kernel packages, never their entries for an outer layer: no infrastructure/, presentation/, framework or driver. A background job (application/background/*.background-job.ts) also imports @ddd-ts-kit/validation and the validation library of the stack, for the schema of its payload.',
  'layer/presentation-no-infrastructure':
    'presentation/ imports application/ (and domain types for mapping), never infrastructure/.',
  'layer/infrastructure-no-presentation':
    'infrastructure/ implements ports of application/ and domain/, never imports presentation/.',
  'context/published-language-only':
    "A file imports from another context only through that context's published-language/.",
  'context/declared-relationship':
    'Importing the published language of another context requires the relationship to be declared in the config.',
  'context/published-language-is-a-contract':
    'published-language/ imports only the kernel, the event declaration helper with the schema library of the project, and other published languages.',
  'language/declared-vocabulary':
    'Under "stack.literals": "named", a value of a closed vocabulary the project declares (an object `as const` with the union type of its name, a permission set of definePermissions) is read through it, never written again as a string literal outside its declaration, a quoted key included: the vocabulary of a context in that context, the one of the platform in the platform and the route groups of the contexts, a permission id and one of the shared kernel everywhere; tests, published languages, the relationship schema and the storage names of the persistence (a column, a table, a schema) are not judged, nor, outside `domain/`, a word whose type says it belongs to another language (a key of an object typed `Record<T, ..>`, a value of one typed `Record<.., T>`, a literal written `satisfies T`, `T` one type of a published language, of a package or of `infrastructure/anti-corruption/` or `infrastructure/external/`) and the types of an outside record declared there; an object is read when each entry is a key and a string literal.',
  'naming/business-name':
    'A variable, parameter, property, destructured or loop binding of domain/ and application/ (and of the shared kernel) is named after the concept it holds, never a generic word such as target, data or item.',
  'purity/no-system-clock':
    'No new Date() without argument, Date.now(), Date() or performance.now() in domain/ or application/: time comes from the Clock port.',
  'purity/no-ambient-randomness':
    'No Math.random, crypto.randomUUID or id library in domain/ or application/: identifiers come from the IdGenerator port.',
  'purity/no-environment': 'No process.env, console, file system or network access in domain/ or application/.',
  'clean/stepdown':
    'A file reads top to bottom: static factories, public members, then protected and private ones, and a function above the functions it calls.',
  'clean/function-size':
    'A function has at most 3 parameters and 30 lines (configurable under `limits`, never above 100); a longer one is doing more than one thing. No function is longer than 100 lines of code: that ceiling is an error whatever the severity of the rule.',
  'clean/no-flag-argument':
    'No boolean parameter on a public method of the domain or a use case: two intentions are two methods.',
  'clean/no-commented-out-code': 'No code in comments. Version control remembers.',
  'clean/no-noise-comment':
    'No comment that restates the code, no banner, no journal, no closing-brace comment, no @param without description.',
  'clean/no-escape-hatch':
    'No any, no non-null assertion, no type assertion outside mappers and infrastructure, no @ts-ignore, no @ts-expect-error without a reason, no eslint-disable without a reason.',
  'clean/no-hash-private':
    'A class member is `private`, never `#name`: one way to say private, the one the compiler checks and the tools of the kit read.',
  'clean/one-export-per-file':
    'A source file exports one class, interface or function, with the types of its own signature, and is named after it in kebab-case; an entry file only re-exports.',
  'clean/file-size':
    'A file is at most 350 lines, tests included, under the source root, `test/` (the end-to-end specs) and `scripts/`: past that it holds more than one responsibility.',
  'clean/no-magic-number':
    'Under "stack.literals": "named", no number literal in domain/ and application/ but 0, 1, -1, an index and a type: a duration, a limit or a rate is named where it is decided, a constant of the module, a `static readonly` or a value object.',
  'domain/aggregate-encapsulation':
    'An aggregate or entity has a private or protected constructor, no public mutable property and no setter.',
  'domain/value-object-immutability':
    'A value object has only readonly properties and never assigns to itself outside its constructor.',
  'domain/value-object-class':
    'Under "stack.values": "classes", a value object is a class: a file of domain/value-objects/ (or a *.vo.ts of the shared kernel) exports one class extending ValueObject, with a private or protected constructor and static factories, and no function or object literal; no exported function of domain/ or of the shared kernel answers a record of data (no spread, nothing a call of the model built).',
  'domain/no-generic-error':
    'domain/ and application/ never `throw new Error(...)`, nor another error of the language, directly or through a `const`: a business failure is a DomainError subclass.',
  'errors/through-factory':
    'Under "stack.refusals": "factories" or "named", a domain error is built by a static factory of its class: no `new` of a class of domain/errors/ outside that class, nor of a class extending DomainRefusal.',
  'errors/constructor-not-public':
    'Under "stack.refusals": "factories" or "named", the constructor of an error class of domain/errors/ is not public: the class extends ConceptError or DomainRefusal and declares none, or declares it private or protected.',
  'errors/factory-name':
    'Under "stack.refusals": "factories", a static factory of an error class is named after the refusal, in the words of the business, and its code is that name in constant case, alone or with the name of the concept. Under "named", the class is named after the refusal, never `...Error`, and a factory after what the refusal is about: for, with, because, on or at, then an upper-case letter, no digit.',
  'application/handler-shape': 'A `*.handler.ts` file exports one class with a single public method, `execute`.',
  'application/command-query-separation': 'A query handler never saves, deletes or publishes.',
  'domain-events/dispatched-on-save':
    'Domain events leave with the save: no `takeRecordedEvents()` in application/ or infrastructure/, no DomainEventDispatcher in a command, a query or a repository adapter.',
  'domain-events/transactional-before-commit':
    'A domain event handler that runs before the commit has only effects the rollback undoes: it depends on the domain of its context, on persistence ports and on kernel ports other than Cache, CachePurger, Lock, RateLimiter, JobScheduler and EventBus; an after-commit handler never depends on IntegrationEventPublisher.',
  'event-sourcing/state-in-apply':
    'An event-sourced aggregate changes its state only in its apply methods (`apply<Fact>`, and `restore` for a snapshot), and an apply method records no event.',
  'event-sourcing/past-tense':
    'The events an event-sourced aggregate imports from domain/events/ are named in the past tense: one word of the fact, the name after the aggregate, is a past participle that does not read as a command at its head.',
  'event-sourcing/store-behind-repository':
    'domain/ and application/ never name the event store, its snapshots, checkpoints, serializer or subscriptions: an event-sourced aggregate is loaded and saved through its repository port.',
  'event-sourcing/projection-never-appends':
    'A projection never appends to a stream: it names no event store, and a projection fed by the event store names no repository of domain/repositories/ either.',
  'event-sourcing/upcaster-required':
    'A stored event names the type of its data in `encode` and declares it, with every named type it reaches, in its codec file; a version above 1 has an upcaster from each version below; and the shape of a version recorded in stored-events.lock.json never changes.',
  'test/no-mocks':
    "No vi.mock, jest.mock, vi.fn, jest.fn, vi.spyOn, jest.spyOn or mocking library in a context's tests: use the fake of the port.",
  'test/no-only-no-skip':
    'No `.only` or `.skip` on a test or a group, no `fit`, `xit` or `xdescribe`, no `.skipIf` or `.runIf` on a constant: every test runs, or runs wherever its condition holds; a behaviour not proven yet is an `it.todo`.',
  'test/title-states-a-rule':
    'The title of a test states the rule it proves: in lower case, what the subject does, after the rows and the criterion it cites; never `should`, `test`, `works`, nor the name of a method or a class. A `describe` names the unit.',
  'test/no-logic':
    'A test holds no `if`, `switch`, ternary, loop or `try`: it arranges, acts and asserts; a case per row is an `it.each`, a decision belongs to a builder, a fake or a helper.',
  'test/assertion-present':
    'Every test asserts something: an `expect`, an `expect...` or `assert...` helper, or the outcome of a scenario (`thenEvents`, `thenError`); a test without a body is written `it.todo`.',
  'test/refusal-by-code':
    'A refusal of the model or of the application is asserted by its code and its facts (thenError, expectRefusal, rejects.toMatchObject({ code }), expectProblem), never by toThrow with a message, a class or nothing; the specs of the adapters and of the platform are not judged.',
  'test/no-snapshot':
    'No snapshot matcher in a test: a snapshot records whatever the code produced and is renewed with one flag; a test asserts the fields the rule depends on.',
  'events/name-format':
    'Domain and integration event names follow <context>.<aggregate>.<fact-in-past-tense>, in kebab-case.',
  'events/outbox-required':
    'With a database, integration events are published through the transactional outbox, never straight to a broker or a bus from a handler.',
  'events/consumer-idempotent':
    'Every integration event handler is registered or declared with a stable consumer name, unique in the project, and a processed-event store.',
  'context/extractable':
    'A context can run alone: its module and its declared classes wire nothing of another context, it reads no table of another context, shares no repository nor port with one and exports no mutable state.',
  'authz/declared':
    'Every command, query and route declares the permission it requires, or declares itself public: nothing is reachable by default.',
  'authz/in-application':
    "The permission is decided in the application layer through the Authorizer port: no role or ownership test in presentation/, no authorization in infrastructure/, no knowledge of the acting user's rights in domain/.",
  'authz/actor-explicit':
    'Use cases receive the actor in the command or query: domain/ and application/ never read the ambient ExecutionScope or ActorContext.',
  'authz/fields-by-schema':
    'A query never shapes its answer by the roles of the actor: a field reserved to some callers is marked on the response schema (withFieldAccess of @ddd-ts-kit/http), not removed by hand under application/queries/.',
  'aspects/outside-in':
    'The decorator form of an aspect is imported only by an adapter in infrastructure/ or by the platform; everywhere else an aspect is applied at the composition root.',
  'tracing/platform-only':
    'Tracing is wired once: `@ddd-ts-kit/tracing` and `@opentelemetry/*` are imported only by the platform directory, `main.ts` and `apps/`.',
  'standard/no-parallel-interface':
    'No home-made copy of a standard interface of the kernel (ILogger, UserContext, PaginatedResult, AuditLog and the like): use the kernel one and extend it by declaration merging.',
  'governance/recorded-deviation':
    'A suppression, a lowered severity, a coverage threshold lowered under the reference, an extra directory, a context declared the control plane of the tenants or an extra allowed package carries a reason and points to a decision record in docs/adr/.',
  'declarations/role-declared':
    'In the declared style, a role file exports a class carrying the decorator of its role, with its names written as string literals (a domain event handler writes none: it is attached under the name its event class declares), and domain/ declares nothing.',
  'declarations/constructor-injection':
    'In the declared style, a class whose decorator lists no dependency states them in its constructor: each parameter is typed by one class, with no `?`, default value, rest or destructuring, and an inherited constructor is one the project can read. Under "stack.dependencies": "signature" a decorator carries no list.',
  'ports/abstract-class':
    'A port is an abstract class with abstract members only: no constructor, no body, no initializer, no private or protected member; a port file declares one abstract class and no interface.',
  'ports/implements-never-extends':
    'An adapter implements its port and never extends it: a class declared with @Repository, @Gateway or @Adapter, a class bound with toClass, and any class of infrastructure/.',
  'ports/no-token-constant':
    'A dependency is named by the class of its port: no `token(..)`, no symbol or string token, no UPPER_SNAKE constant in a dependency list, no `*.ports.ts` or `tokens.ts` file.',
  'ports/no-concrete-dependency':
    'A dependency is named by its port, never by the class that implements one: nothing imported from infrastructure/ or from test/fakes/ in a dependency list, nor as the type of a constructor parameter of a declared class.',
  'ports/value-import':
    'A port named in a dependency list or given to `bind` is imported as a value, never with `import type`: the class is the injection token, and a type import erases it.',
  'scheduling/job-triggers-use-case':
    'A job lives in application/scheduling/*.job.ts, implements ScheduledJob and only sends commands: no repository among its dependencies, no import of aggregates, entities, domain services or infrastructure/.',
  'lifecycle/status-through-machine':
    'The status of an aggregate that has a state machine changes only through it: an aggregate that writes a status imports domain/state-machines/<aggregate>.state-machine.ts and writes it from machine.next(..) or machine.start(..), or copies a status already read.',
  'process/sends-commands-only':
    'A process manager of application/processes/*.process.ts changes the world only through the commands it decides: it imports no aggregate, entity, repository, domain service, port or infrastructure, of its context or another.',
  'scheduling/job-name':
    'A job is named `<context>.<job-name>` by a string literal in lower-case kebab-case, the context being its own; its systemActor carries the same name; the name is unique in the project.',
  'schema/presentation-only':
    'Under "stack.schemas": "shared", a schema of the HTTP contract lives in presentation/: of its context, or of the shared kernel when several contexts answer with it. The shared kernel declares no schema anywhere else, and no domain, application, infrastructure or published language imports one of its presentation/.',
  'imports/alias-only':
    'A file of the project is imported by its alias (`@/...`), never by a relative path, the same directory included; an alias path holds no `.` or `..` segment. Holds under the source root, `test/` and `scripts/`; the files directly under `test/support/`, which a test runner loads before any alias exists, import one another by `./<name>`, ending with `.ts` under `js`.',
  'imports/extension':
    'An import of a file of the project ends as "importExtension" says: with no extension under `none`, with `.js` under `js`. Holds under the source root, `test/` and `scripts/`.',
  'presentation/controller-shape':
    'A `*.controller.ts` file whose class carries `@Controller` of `@ddd-ts-kit/http` exports that one class, with a single public method, `handle`: one class per route.',
  'presentation/controller-delegates':
    'A controller decides nothing: its constructor takes the bus of its method (`CommandBus` for POST, PUT, PATCH and DELETE, `QueryBus` for GET and HEAD), a request mapper and a serializer, and nothing else.',
  'presentation/guard-at-the-edge':
    'A guard controls the caller at the edge: a `*.guard.ts` file imports nothing from `domain/` or `infrastructure/`, no repository, no unit of work and no command bus.',
  'presentation/shared-cache-varies':
    'A route, a controller or a route group that knows its caller (behind a guard other than `Public`, or naming security schemes) and declares a `public` cache policy names in `vary` the request headers its answer depends on: a shared cache never hands the answer of one caller to the next.',
} as const;

/** The id of a rule the ESLint plugin holds, alone or with `ddd-ts-kit check`. */
export type DescribedRuleId = keyof typeof RULE_DESCRIPTIONS;
