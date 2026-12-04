import { describe, expect, it } from 'vitest';
import { ProjectSource } from '../src/doctor/moves/project-source';
import { UPGRADE_MOVES } from '../src/doctor/moves/upgrade-moves';
import { lines } from './rules-support';

function rewrittenBy(move: string, file: string, text: string): string {
  const rewrite = UPGRADE_MOVES.find(({ name }) => name === move)?.rewrite;

  return rewrite?.(new ProjectSource(file, text)) ?? text;
}

const EVENT = 'src/billing/domain/events/invoice-paid.event.ts';
const ADAPTER = 'src/billing/infrastructure/persistence/in-memory-invoices.ts';
const OPENING = "export class InvoicePaid extends NamedDomainEvent('billing.invoice.paid') {";
const CONSTRUCTOR = ['  constructor(readonly aggregateId: string, readonly occurredAt: Date) {', '    super();', '  }'];
const DAY = ['  get day(): string {', '    return this.occurredAt.toISOString().slice(0, 10);', '  }'];

function event(...members: string[]): string {
  return lines(OPENING, ...members, '}');
}

describe('a constructor of the two alone, deleted among the other members of its class', () => {
  it.each([
    {
      what: 'followed directly by another member, after a blank line: the blank line stays between the members left',
      before: event('  static readonly version = 2;', '', ...CONSTRUCTOR, ...DAY),
      after: event('  static readonly version = 2;', '', ...DAY),
    },
    {
      what: 'between two members that touch it',
      before: event('  static readonly version = 2;', ...CONSTRUCTOR, ...DAY),
      after: event('  static readonly version = 2;', ...DAY),
    },
    {
      what: 'last, after a blank line: the blank line goes with it',
      before: event('  static readonly version = 2;', '', ...CONSTRUCTOR),
      after: event('  static readonly version = 2;'),
    },
    {
      what: 'last, with no blank line before it',
      before: event('  static readonly version = 2;', ...CONSTRUCTOR),
      after: event('  static readonly version = 2;'),
    },
    {
      what: 'first, followed directly by another member',
      before: event(...CONSTRUCTOR, ...DAY),
      after: event(...DAY),
    },
    {
      what: 'first, in a file of Windows line ends',
      before: event(...CONSTRUCTOR, '', ...DAY).replaceAll('\n', '\r\n'),
      after: event(...DAY).replaceAll('\n', '\r\n'),
    },
  ])('$what', ({ before, after }) => {
    expect(rewrittenBy('domain-event-constructor', EVENT, before)).toBe(after);
    expect(rewrittenBy('domain-event-constructor', EVENT, after)).toBe(after);
  });
});

describe('a source the rewrites cannot read to its end', () => {
  it.each([
    { what: 'a base class whose parenthesis never closes', text: `export class A extends NamedDomainEvent('a' {\n` },
    { what: 'a class with no body', text: "export class A extends NamedDomainEvent('a')\n" },
    { what: 'a class whose body never closes', text: `${OPENING}\n${CONSTRUCTOR.join('\n')}\n` },
    { what: 'a constructor declared without a body', text: event('  constructor(readonly aggregateId: string);') },
    {
      what: 'a constructor whose parameters never close',
      text: event('  constructor(readonly aggregateId: string {', '  }'),
    },
    {
      what: 'a constructor without super',
      text: event('  constructor(readonly aggregateId: string, readonly occurredAt: Date) {', '  }'),
    },
    {
      what: 'a super whose parenthesis never closes',
      text: event('  constructor(readonly aggregateId: string, readonly occurredAt: Date) {', '    super(;', '  }'),
    },
  ])('leaves an event class as it is: $what', ({ text }) => {
    expect(rewrittenBy('domain-event-constructor', EVENT, text)).toBe(text);
  });

  it('leaves a version as it is when the parenthesis of the rebuild never closes', () => {
    const text = 'const found = Invoice.rehydrate(row.id, {;\nfound.version = row.version;\nreturn found;\n';

    expect(rewrittenBy('aggregate-version', ADAPTER, text)).toBe(text);
  });

  it('says the version an aggregate was loaded at wherever the three statements stand: a module, a block left open, a function', () => {
    const three = (indent: string): string[] =>
      ['const found = Invoice.rehydrate(row.id);', 'found.version = row.version;', 'return found;'].map(
        (statement) => `${indent}${statement}`,
      );

    expect(rewrittenBy('aggregate-version', ADAPTER, lines(...three('')))).toBe(
      lines(
        "import { loadedAt } from '@ddd-ts-kit/kernel/infrastructure';",
        '',
        'return loadedAt(Invoice.rehydrate(row.id), row.version);',
      ),
    );

    expect(rewrittenBy('aggregate-version', ADAPTER, lines('function loaded(row: Row) {', ...three('  ')))).toBe(
      lines(
        "import { loadedAt } from '@ddd-ts-kit/kernel/infrastructure';",
        '',
        'function loaded(row: Row) {',
        '  return loadedAt(Invoice.rehydrate(row.id), row.version);',
      ),
    );

    expect(rewrittenBy('aggregate-version', ADAPTER, lines('function loaded(row: Row) {', ...three('  '), '}'))).toBe(
      lines(
        "import { loadedAt } from '@ddd-ts-kit/kernel/infrastructure';",
        '',
        'function loaded(row: Row) {',
        '  return loadedAt(Invoice.rehydrate(row.id), row.version);',
        '}',
      ),
    );
  });

  it('writes a new import as the last one of the file is written, a statement that shares its line left alone', () => {
    const text = lines(
      'import { ConcurrencyError } from "@ddd-ts-kit/kernel/infrastructure"; const held = 1',
      '',
      'export const taken = takeAll(saved.pullEvents())',
    );

    expect(rewrittenBy('recorded-events', ADAPTER, text)).toBe(
      lines(
        'import { ConcurrencyError } from "@ddd-ts-kit/kernel/infrastructure";',
        'import { takeRecordedEvents } from "@ddd-ts-kit/kernel/infrastructure"; const held = 1',
        '',
        'export const taken = takeAll(takeRecordedEvents(saved))',
      ),
    );
  });
});
