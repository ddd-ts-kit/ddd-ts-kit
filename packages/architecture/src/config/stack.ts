export const VALIDATION_STACKS = ['zod', 'class-validator', 'typebox', 'standard-schema', 'none'] as const;
export const STYLES = ['declared', 'explicit'] as const;
export const ASSEMBLIES = ['barrel', 'discovery'] as const;
export const DEPENDENCY_STATEMENTS = ['signature', 'listed'] as const;
export const REFUSAL_FORMS = ['named', 'factories', 'classes'] as const;
export const SCHEMA_FORMS = ['shared', 'per-route'] as const;
export const LITERAL_FORMS = ['named', 'free'] as const;
export const VALUE_FORMS = ['classes', 'free'] as const;

export type ValidationStack = (typeof VALIDATION_STACKS)[number];

/** The choices of `stack` a rule reads; the others only concern the generators of the CLI. */
export interface Stack {
  /**
   * How a context is written: `declared`, each class says what it is with a decorator of
   * `@ddd-ts-kit/kernel/declarations` and there is no module file; `explicit`, every binding is
   * written in `<context>.module.ts`. A config that says nothing was written before the declared
   * style existed: it is explicit.
   */
  readonly style: (typeof STYLES)[number];
  /** How a declared context reaches the composition root: one generated barrel, or discovery of its role files at startup. */
  readonly assembly: (typeof ASSEMBLIES)[number];
  /**
   * Where a declared class states what it depends on: `signature`, its constructor parameters and
   * nowhere else (the generated file of its context registers the list read from them);
   * `listed`, the last argument of its decorator. A config that says nothing was written when
   * every decorator listed its dependencies: it is `listed`, and both forms run in either.
   */
  readonly dependencies: (typeof DEPENDENCY_STATEMENTS)[number];
  /**
   * How a domain error is written: `named`, one class per refusal, named after it and extending
   * `DomainRefusal`, built by static factories named after what it is about
   * (`SlotTaken.forCalendar(..)`), its code read from the closed list `<context>.codes.ts` of
   * its context; `factories`, one error class per concept of the model, each refusal built by a
   * static factory named in the words of the business (`AppointmentError.slotTaken(..)`); both
   * are held by the `errors/*` rules. `classes`, one class per error, built with `new`. A config
   * that says nothing was written when every error was a class: it is `classes`, and every form
   * runs in any.
   */
  readonly refusals: (typeof REFUSAL_FORMS)[number];
  /**
   * How the schemas of the HTTP contract are written: `shared`, a shape several routes use is
   * declared once (`generate schema`), documented once in the contract and referenced, a command
   * answers with the `Accepted` schema of the platform, and the `schema/*` rules hold it;
   * `per-route`, each route declares its own schemas, an identifier answer included. A config
   * that says nothing was written when every route declared its own: it is `per-route`.
   */
  readonly schemas: (typeof SCHEMA_FORMS)[number];
  /**
   * How the code writes a closed value and a number: `named`, a value a closed vocabulary of the
   * project declares is read through it (`language/declared-vocabulary`) and a number of the
   * domain or the application has a name (`clean/no-magic-number`, ESLint); `free`, both rules
   * are silent. A config that says nothing was written before the rules existed: it is `free`.
   */
  readonly literals: (typeof LITERAL_FORMS)[number];
  /**
   * How a value of the model is written: `classes`, a value object class extending `ValueObject`,
   * built by static factories, and never a function that builds a plain object
   * (`domain/value-object-class`); `free`, the rule is silent. A config that says nothing was
   * written before the rule existed: it is `free`.
   */
  readonly values: (typeof VALUE_FORMS)[number];
  /** Kept as written: with `prisma` the generated client under `generated/` has an import alias of its own. */
  readonly orm: string;
}
