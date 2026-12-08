import { cyclesIn } from '../check/support/cycles-in';
import type { BoundaryFacts, Consumption } from './boundary-facts';
import type { BoundarySignal } from './boundary-signal';

/** A supplier and its customer exchange a handful of events; from five types on, one rarely changes without the other. */
const MANY_EVENTS = 5;

/** Below ten source files a shared kernel is a few value objects, whatever the size of the contexts beside it. */
const SHARED_KERNEL_FLOOR = 10;

/** Below ten rows a context is too small for its share of the plan to say anything. */
const PLAN_ROWS_FLOOR = 10;

/** Three times the median of the others: a core context plans more than the rest, one that far ahead may hold two vocabularies. */
const PLAN_ROWS_FACTOR = 3;

/** The signals the facts of a project hold, in the order of their kinds; none when no boundary asks for a look. */
export function boundarySignals(facts: BoundaryFacts): BoundarySignal[] {
  return [...manyEvents(facts), ...eventCycles(facts), ...sharedKernel(facts), ...planRows(facts)];
}

/** Two contexts that exchange many events may be one. */
function manyEvents({ consumptions }: BoundaryFacts): BoundarySignal[] {
  return consumptions
    .filter(({ events }) => events >= MANY_EVENTS)
    .map(({ consumer, publisher, events }) => ({
      kind: 'many-events',
      subject: `${publisher} -> ${consumer}`,
      contexts: [publisher, consumer],
      fact: `${consumer} consumes ${events} integration events of ${publisher} (${MANY_EVENTS} or more)`,
      skill: 'bounded-contexts',
    }));
}

/** Contexts that each wait for an event of the next, back to the first: none is upstream. */
function eventCycles({ contexts, consumptions }: BoundaryFacts): BoundarySignal[] {
  const publishersOf = (consumer: string): string[] =>
    consumptions.filter((consumption) => consumption.consumer === consumer).map(({ publisher }) => publisher);

  return cyclesIn(
    contexts.map(({ context }) => context),
    publishersOf,
  ).map((cycle) => ({
    kind: 'event-cycle',
    subject: cycle.join(', '),
    contexts: cycle,
    fact: `integration events consumed in a cycle (${stepsOf(cycle, consumptions).join(', ')})`,
    skill: 'context-map',
  }));
}

/** Each context of a cycle with what it consumes of the next one, the last of the first. */
function stepsOf(cycle: readonly string[], consumptions: readonly Consumption[]): string[] {
  return cycle.map((consumer, index) => {
    const publisher = cycle[(index + 1) % cycle.length];
    const step = consumptions.find((found) => found.consumer === consumer && found.publisher === publisher);

    return `${consumer} ${step?.events ?? 0} of ${publisher}`;
  });
}

/** A shared kernel larger than a context is a context nobody named, or concepts that have a home elsewhere. */
function sharedKernel({ contexts, sharedKernel: kernel }: BoundaryFacts): BoundarySignal[] {
  const [smallest] = contexts
    .filter(({ sourceFiles }) => sourceFiles > 0)
    .sort((left, right) => left.sourceFiles - right.sourceFiles);

  if (
    kernel.sourceFiles < SHARED_KERNEL_FLOOR ||
    smallest === undefined ||
    kernel.sourceFiles <= smallest.sourceFiles
  ) {
    return [];
  }

  return [
    {
      kind: 'shared-kernel',
      subject: kernel.directory,
      contexts: [smallest.context],
      fact: `${kernel.sourceFiles} source files, more than the smallest context (${smallest.context}, ${smallest.sourceFiles})`,
      skill: 'bounded-contexts',
    },
  ];
}

/** A context that takes far more of the plan than the others may be growing two vocabularies. */
function planRows({ planRows: counts }: BoundaryFacts): BoundarySignal[] {
  return counts.flatMap(({ context, rows }) => {
    const others = counts.filter((count) => count.context !== context).map((count) => count.rows);

    if (rows < PLAN_ROWS_FLOOR || others.length === 0 || rows < PLAN_ROWS_FACTOR * medianOf(others)) {
      return [];
    }

    return [
      {
        kind: 'plan-rows',
        subject: context,
        contexts: [context],
        fact: `${rows} rows of the plan, the median of the other contexts is ${medianOf(others)}`,
        skill: 'bounded-contexts',
      },
    ];
  });
}

/** The median of a list that holds at least one number. */
function medianOf(numbers: readonly number[]): number {
  const sorted = [...numbers].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;

  return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? 0) + upper) / 2;
}
