import { oncePerFile } from './once-per-file';
import type { Places } from './places';
import { eventClassBodies } from './rewrites/event-class-bodies';

const FORMER = /(?<![\w$.])readonly\s+(?:aggregateId|occurredAt)(?![\w$])|(?<![\w$.])super\s*\(\s*\)/g;

/**
 * Where a class that extends `NamedDomainEvent(...)` still declares `aggregateId` or `occurredAt`
 * as a property, or hands nothing to `super`: read inside such a class alone, so that a command
 * or an error of the same file, whose `super()` is right, is no place.
 */
export const formerEventConstructor: Places = oncePerFile(({ sources }) =>
  sources
    .filter((source) => source.text.includes('NamedDomainEvent'))
    .flatMap((source) => {
      const bodies = eventClassBodies(source.code);

      return [...source.code.matchAll(FORMER)]
        .filter(({ index }) => bodies.some(({ start, end }) => start < index && index < end))
        .map(({ index }) => source.at(index));
    }),
);
