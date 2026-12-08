import { describe, expect, it } from 'vitest';
import type { BoundaryFacts } from '../src/boundaries/boundary-facts';
import { boundarySignals } from '../src/boundaries/boundary-signals';
import { formatBoundaries } from '../src/boundaries/format-boundaries';

function factsOf(overrides: Partial<BoundaryFacts>): BoundaryFacts {
  return {
    contexts: [
      { context: 'billing', sourceFiles: 20 },
      { context: 'shipping', sourceFiles: 12 },
    ],
    consumptions: [],
    sharedKernel: { directory: 'src/shared-kernel', sourceFiles: 0 },
    planRows: [],
    ...overrides,
  };
}

describe('boundary signals, the events two contexts exchange', () => {
  it('says nothing of a pair below five event types, and names the pair from five on', () => {
    const four = factsOf({ consumptions: [{ consumer: 'shipping', publisher: 'billing', events: 4 }] });
    const five = factsOf({ consumptions: [{ consumer: 'shipping', publisher: 'billing', events: 5 }] });

    expect(boundarySignals(four)).toEqual([]);

    expect(boundarySignals(five)).toEqual([
      {
        kind: 'many-events',
        subject: 'billing -> shipping',
        contexts: ['billing', 'shipping'],
        fact: 'shipping consumes 5 integration events of billing (5 or more)',
        skill: 'bounded-contexts',
      },
    ]);
  });

  it('names two contexts that consume events of each other, with the count each way', () => {
    const signals = boundarySignals(
      factsOf({
        consumptions: [
          { consumer: 'shipping', publisher: 'billing', events: 3 },
          { consumer: 'billing', publisher: 'shipping', events: 1 },
        ],
      }),
    );

    expect(signals).toEqual([
      {
        kind: 'event-cycle',
        subject: 'billing, shipping',
        contexts: ['billing', 'shipping'],
        fact: 'integration events consumed in a cycle (billing 1 of shipping, shipping 3 of billing)',
        skill: 'context-map',
      },
    ]);
  });

  it('names a cycle through more than two contexts once', () => {
    const signals = boundarySignals(
      factsOf({
        contexts: ['billing', 'notifications', 'shipping'].map((context) => ({ context, sourceFiles: 10 })),
        consumptions: [
          { consumer: 'shipping', publisher: 'billing', events: 1 },
          { consumer: 'notifications', publisher: 'shipping', events: 2 },
          { consumer: 'billing', publisher: 'notifications', events: 1 },
        ],
      }),
    );

    expect(signals.map(({ kind, subject, fact }) => ({ kind, subject, fact }))).toEqual([
      {
        kind: 'event-cycle',
        subject: 'billing, notifications, shipping',
        fact: 'integration events consumed in a cycle (billing 1 of notifications, notifications 2 of shipping, shipping 1 of billing)',
      },
    ]);
  });
});

describe('boundary signals, the shared kernel', () => {
  it('says nothing of a shared kernel below ten source files, whatever the contexts hold', () => {
    const facts = factsOf({
      contexts: [{ context: 'billing', sourceFiles: 2 }],
      sharedKernel: { directory: 'src/shared-kernel', sourceFiles: 9 },
    });

    expect(boundarySignals(facts)).toEqual([]);
  });

  it('names a shared kernel that holds more source files than the smallest context that has some', () => {
    const facts = factsOf({
      contexts: [
        { context: 'billing', sourceFiles: 30 },
        { context: 'notifications', sourceFiles: 0 },
        { context: 'shipping', sourceFiles: 11 },
      ],
      sharedKernel: { directory: 'src/kernel', sourceFiles: 12 },
    });

    expect(boundarySignals(facts)).toEqual([
      {
        kind: 'shared-kernel',
        subject: 'src/kernel',
        contexts: ['shipping'],
        fact: '12 source files, more than the smallest context (shipping, 11)',
        skill: 'bounded-contexts',
      },
    ]);
  });

  it('says nothing while every context holds as much as the shared kernel, or no context holds a source file', () => {
    const smaller = factsOf({ sharedKernel: { directory: 'src/shared-kernel', sourceFiles: 12 } });

    const alone = factsOf({
      contexts: [{ context: 'billing', sourceFiles: 0 }],
      sharedKernel: { directory: 'src/shared-kernel', sourceFiles: 12 },
    });

    expect(boundarySignals(smaller)).toEqual([]);
    expect(boundarySignals(alone)).toEqual([]);
  });
});

describe('boundary signals, the rows of the plan', () => {
  it('names a context with ten rows or more and at least three times the median of the others', () => {
    const facts = factsOf({
      planRows: [
        { context: 'billing', rows: 14 },
        { context: 'notifications', rows: 3 },
        { context: 'shipping', rows: 6 },
      ],
    });

    expect(boundarySignals(facts)).toEqual([
      {
        kind: 'plan-rows',
        subject: 'billing',
        contexts: ['billing'],
        fact: '14 rows of the plan, the median of the other contexts is 4.5',
        skill: 'bounded-contexts',
      },
    ]);
  });

  it('says nothing below ten rows, below three times the median, or when no other context has a row', () => {
    const few = factsOf({
      planRows: [
        { context: 'billing', rows: 9 },
        { context: 'shipping', rows: 1 },
      ],
    });

    const even = factsOf({
      planRows: [
        { context: 'billing', rows: 14 },
        { context: 'notifications', rows: 5 },
        { context: 'shipping', rows: 11 },
      ],
    });

    const alone = factsOf({ planRows: [{ context: 'billing', rows: 40 }] });

    expect(boundarySignals(few)).toEqual([]);
    expect(boundarySignals(even)).toEqual([]);
    expect(boundarySignals(alone)).toEqual([]);
  });
});

describe('boundary signals for a reader', () => {
  it('says none when nothing was found', () => {
    expect(formatBoundaries([])).toBe('Boundary signals: none');
  });

  it('gives each signal one line: what it is about, the fact with its numbers, the skill to open', () => {
    const signals = boundarySignals(
      factsOf({
        consumptions: [{ consumer: 'shipping', publisher: 'billing', events: 6 }],
        planRows: [
          { context: 'billing', rows: 15 },
          { context: 'shipping', rows: 5 },
        ],
      }),
    );

    expect(formatBoundaries(signals)).toBe(
      [
        'Boundary signals: 2, each a reason to look at a boundary again with its owner, never a failure',
        '  billing -> shipping: shipping consumes 6 integration events of billing (5 or more) (skill ddd-ts-kit:bounded-contexts)',
        '  billing: 15 rows of the plan, the median of the other contexts is 5 (skill ddd-ts-kit:bounded-contexts)',
      ].join('\n'),
    );
  });
});
