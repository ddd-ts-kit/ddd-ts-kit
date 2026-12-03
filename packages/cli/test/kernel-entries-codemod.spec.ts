import { describe, expect, it } from 'vitest';
import { toKernelEntries } from '../src/kernel-entries/to-kernel-entries';

const lines = (...written: string[]): string => `${written.join('\n')}\n`;
const moved = (source: string): string => toKernelEntries(source).text;

describe('a source moved to the entries of the kernel', () => {
  it('names the entry of a statement whose names all go there, its layout kept', () => {
    expect(moved("import { Clock, CommandBus } from '@ddd-ts-kit/kernel';\n")).toBe(
      "import { Clock, CommandBus } from '@ddd-ts-kit/kernel/application';\n",
    );

    expect(moved(lines('import type {', '  Clock, // the time', '  CommandBus,', '} from "@ddd-ts-kit/kernel"'))).toBe(
      lines('import type {', '  Clock, // the time', '  CommandBus,', '} from "@ddd-ts-kit/kernel/application"'),
    );
  });

  it('splits a statement by entry: the domain stays at the root, each other name follows it from its entry', () => {
    const source = lines(
      "import { AggregateRoot, Clock, InMemoryCache, type CommandBus, FixedClock } from '@ddd-ts-kit/kernel';",
      "import { Money } from './money.vo';",
    );

    expect(toKernelEntries(source)).toEqual({
      text: lines(
        "import { AggregateRoot } from '@ddd-ts-kit/kernel';",
        "import { Clock, type CommandBus } from '@ddd-ts-kit/kernel/application';",
        "import { InMemoryCache } from '@ddd-ts-kit/kernel/infrastructure';",
        "import { FixedClock } from '@ddd-ts-kit/kernel/testing';",
        "import { Money } from './money.vo';",
      ),
      moved: [
        { name: 'Clock', to: '@ddd-ts-kit/kernel/application' },
        { name: 'InMemoryCache', to: '@ddd-ts-kit/kernel/infrastructure' },
        { name: 'CommandBus', to: '@ddd-ts-kit/kernel/application' },
        { name: 'FixedClock', to: '@ddd-ts-kit/kernel/testing' },
      ],
      manual: [],
    });
  });

  it('reads import type, an alias and a statement on several lines', () => {
    const source = lines(
      'import type {',
      '  Clock as Time,',
      '  DomainEvent,',
      '  type UnitOfWork,',
      "} from '@ddd-ts-kit/kernel';",
    );

    expect(moved(source)).toBe(
      lines(
        "import type { DomainEvent } from '@ddd-ts-kit/kernel';",
        "import type { Clock as Time, UnitOfWork } from '@ddd-ts-kit/kernel/application';",
      ),
    );
  });

  it('joins the import of the entry the file already holds, a type beside values written as a type', () => {
    const source = lines(
      "import { NotFoundError, type Clock, IdGenerator } from '@ddd-ts-kit/kernel';",
      "import { CommandBus } from '@ddd-ts-kit/kernel/application';",
      "import type { Page } from '@ddd-ts-kit/kernel/application';",
      "import type { Cache } from '@ddd-ts-kit/kernel';",
    );

    expect(moved(source)).toBe(
      lines(
        "import { NotFoundError } from '@ddd-ts-kit/kernel';",
        "import { CommandBus, type Clock, IdGenerator } from '@ddd-ts-kit/kernel/application';",
        "import type { Page, Cache } from '@ddd-ts-kit/kernel/application';",
      ),
    );
  });

  it('binds a name once: one the entry already brings is not imported twice, and a type given as a value becomes the value', () => {
    const source = lines(
      "import { Clock, CommandBus } from '@ddd-ts-kit/kernel';",
      "import { type Clock, type CommandBus as Bus, Cache } from '@ddd-ts-kit/kernel/application';",
      "import { ok } from '@ddd-ts-kit/kernel';",
    );

    expect(moved(source)).toBe(
      lines(
        "import { Clock, type CommandBus as Bus, Cache, CommandBus } from '@ddd-ts-kit/kernel/application';",
        "import { ok } from '@ddd-ts-kit/kernel';",
      ),
    );
  });
});

describe('a name that changes entry, an import or a re-export', () => {
  it('moves a name between two entries, the staging of files to the application among them', () => {
    const source = lines(
      "import { AcceptEveryFileScanner, FileStaging, TenantFileKeys } from '@ddd-ts-kit/kernel/files';",
      "import { FixedClock, InMemoryCache } from '@ddd-ts-kit/kernel/infrastructure';",
    );

    expect(moved(source)).toBe(
      lines(
        "import { AcceptEveryFileScanner, TenantFileKeys } from '@ddd-ts-kit/kernel/files';",
        "import { FileStaging } from '@ddd-ts-kit/kernel/application';",
        "import { InMemoryCache } from '@ddd-ts-kit/kernel/infrastructure';",
        "import { FixedClock } from '@ddd-ts-kit/kernel/testing';",
      ),
    );
  });

  it('takes the two errors an adapter raises on the answer of a database from the infrastructure, their parents left at the root', () => {
    const source = lines(
      "import { ConcurrencyError, ConflictError, TransactionConflictError } from '@ddd-ts-kit/kernel';",
      "import { UniqueViolationError } from '@ddd-ts-kit/kernel';",
    );

    expect(moved(source)).toBe(
      lines(
        "import { ConcurrencyError, ConflictError } from '@ddd-ts-kit/kernel';",
        "import { TransactionConflictError, UniqueViolationError } from '@ddd-ts-kit/kernel/infrastructure';",
      ),
    );
  });

  it('takes the code list of the kit from the application, beside the bus a route already reads there', () => {
    const source = lines(
      "import { err, KitCodes, ok } from '@ddd-ts-kit/kernel';",
      "import type { QueryBus } from '@ddd-ts-kit/kernel/application';",
      "import type { KitCode } from '@ddd-ts-kit/kernel';",
    );

    expect(moved(source)).toBe(
      lines(
        "import { err, ok } from '@ddd-ts-kit/kernel';",
        "import { KitCodes } from '@ddd-ts-kit/kernel/application';",
        "import type { QueryBus, KitCode } from '@ddd-ts-kit/kernel/application';",
      ),
    );

    expect(moved("import { KitCodes } from '@ddd-ts-kit/kernel';\n")).toBe(
      "import { KitCodes } from '@ddd-ts-kit/kernel/application';\n",
    );
  });

  it('moves the names of a re-export as those of an import, each kind to its own statement', () => {
    const source = lines(
      "import { Clock } from '@ddd-ts-kit/kernel';",
      "export { AggregateRoot, Clock, type Cache } from '@ddd-ts-kit/kernel';",
      "export type { Page } from '@ddd-ts-kit/kernel';",
      "export * from './money.vo';",
    );

    expect(moved(source)).toBe(
      lines(
        "import { Clock } from '@ddd-ts-kit/kernel/application';",
        "export { AggregateRoot } from '@ddd-ts-kit/kernel';",
        "export { Clock, type Cache } from '@ddd-ts-kit/kernel/application';",
        "export type { Page } from '@ddd-ts-kit/kernel/application';",
      ) + "export * from './money.vo';\n",
    );
  });

  it('writes a name per line once the statement no longer fits, in the style of the statement it leaves', () => {
    const source =
      'import { ok, Clock, CommandBus, QueryBus, EventBus, IntegrationEventPublisher, DomainEventDispatcher, ExecutionScope } from "@ddd-ts-kit/kernel"\n';

    expect(moved(source)).toBe(
      lines(
        'import { ok } from "@ddd-ts-kit/kernel"',
        'import {',
        '  Clock,',
        '  CommandBus,',
        '  QueryBus,',
        '  EventBus,',
        '  IntegrationEventPublisher,',
        '  DomainEventDispatcher,',
        '  ExecutionScope,',
        '} from "@ddd-ts-kit/kernel/application"',
      ),
    );
  });

  it('leaves what a comment or a string holds, the declarations entry and the other packages', () => {
    const source = lines(
      "// import { Clock } from '@ddd-ts-kit/kernel';",
      "import { Repository } from '@ddd-ts-kit/kernel/declarations';",
      "import { Clock } from '@acme/kernel';",
      'const sample = "import { Clock } from \'@ddd-ts-kit/kernel\';";',
    );

    expect(toKernelEntries(source)).toEqual({ text: source, moved: [], manual: [] });
  });

  it('changes nothing the second time', () => {
    const source = lines(
      "import { AggregateRoot, Clock, InMemoryCache, type CommandBus } from '@ddd-ts-kit/kernel';",
      "export { FixedClock, FileStaging } from '@ddd-ts-kit/kernel/files';",
    );

    const once = toKernelEntries(source).text;

    expect(once).not.toBe(source);
    expect(toKernelEntries(once)).toEqual({ text: once, moved: [], manual: [] });
  });
});

describe('what the names of the kernel are not the whole of', () => {
  it('declares an augmentation on the entry of the interfaces it extends', () => {
    const source = lines(
      "declare module '@ddd-ts-kit/kernel' {",
      '  interface SessionExtensions {',
      '    readonly locale: string;',
      '  }',
      '  interface LogFields {',
      '    readonly invoiceId?: string;',
      '  }',
      '}',
    );

    expect(toKernelEntries(source)).toEqual({
      text: source.replace("'@ddd-ts-kit/kernel'", "'@ddd-ts-kit/kernel/application'"),
      moved: [],
      manual: [],
    });
  });

  it('constructs the class that implements a port the kernel made of a class, and keeps the port where it is named', () => {
    const platform = lines(
      "import { AcceptEveryFileScanner, FileStaging } from '@ddd-ts-kit/kernel/files';",
      'builder.bind(FileStaging).toFactory(() => new FileStaging(storage, new AcceptEveryFileScanner(), reporter));',
    );

    const spec = lines(
      "import { FileStaging, InMemoryFileStorage } from '@ddd-ts-kit/kernel/files';",
      'const staging = new FileStaging(new InMemoryFileStorage(), scanner, reporter);',
    );

    expect(moved(platform)).toBe(
      lines(
        "import { AcceptEveryFileScanner, StorageFileStaging } from '@ddd-ts-kit/kernel/files';",
        "import { FileStaging } from '@ddd-ts-kit/kernel/application';",
        'builder.bind(FileStaging).toFactory(() => new StorageFileStaging(storage, new AcceptEveryFileScanner(), reporter));',
      ),
    );

    expect(moved(spec)).toBe(
      lines(
        "import { StorageFileStaging, InMemoryFileStorage } from '@ddd-ts-kit/kernel/files';",
        'const staging = new StorageFileStaging(new InMemoryFileStorage(), scanner, reporter);',
      ),
    );
  });

  it('says, with its line, what it leaves: a namespace, a dynamic import, an augmentation of two entries, a name the kernel does not export', () => {
    const otherwise = (line: number): string =>
      `line ${line}: names the root of the kernel in a form the command does not read (a namespace, \`export *\`, \`declare module\`, a dynamic import, a mock): the root exports the domain alone, take the other names from their entry.`;

    const source = lines(
      "import * as kernel from '@ddd-ts-kit/kernel';",
      "import { Authorizer, ok } from '@ddd-ts-kit/kernel';",
      "const loaded = await import('@ddd-ts-kit/kernel');",
      "declare module '@ddd-ts-kit/kernel' {",
      '  interface SessionExtensions {}',
      '  interface DomainEvent {}',
      '}',
    );

    expect(toKernelEntries(source)).toEqual({
      text: source,
      moved: [],
      manual: ['line 2: Authorizer is not a name the kernel exports.', otherwise(1), otherwise(3), otherwise(4)],
    });
  });

  it('names one entry in a statement it does not write again, and says the one whose names go to several', () => {
    const one = "import { Clock, /* the bus */ CommandBus } from '@ddd-ts-kit/kernel'; export const a = 1;\n";
    const several = "import { ok, /* the time */ Clock } from '@ddd-ts-kit/kernel';\n";

    expect(moved(one)).toBe(one.replace("'@ddd-ts-kit/kernel'", "'@ddd-ts-kit/kernel/application'"));

    expect(toKernelEntries(several)).toEqual({
      text: several,
      moved: [],
      manual: [
        'line 1: names of several entries of the kernel in a statement the command does not write again: name each from its entry.',
      ],
    });
  });
});

describe('a name the domain reads, exported by the root of the kernel again', () => {
  it('takes the stamp of an event, the grammar of a tenant id and the erased text back from the root, where a domain reads them', () => {
    const source = lines(
      "import { ValueObject } from '@ddd-ts-kit/kernel';",
      "import { isNewer, stampOf, type EventStamp } from '@ddd-ts-kit/kernel/application';",
      "import { ERASED_PERSONAL_DATA, isTenantId } from '@ddd-ts-kit/kernel/application';",
    );

    const once = toKernelEntries(source);

    expect(once.text).toBe(
      lines(
        "import { ValueObject, isNewer, type EventStamp, ERASED_PERSONAL_DATA, isTenantId } from '@ddd-ts-kit/kernel';",
        "import { stampOf } from '@ddd-ts-kit/kernel/application';",
      ),
    );

    expect(once.moved.map(({ name, to }) => `${name} ${to}`)).toEqual([
      'isNewer @ddd-ts-kit/kernel',
      'EventStamp @ddd-ts-kit/kernel',
      'ERASED_PERSONAL_DATA @ddd-ts-kit/kernel',
      'isTenantId @ddd-ts-kit/kernel',
    ]);

    expect(toKernelEntries(once.text)).toEqual({ text: once.text, moved: [], manual: [] });
  });
});
