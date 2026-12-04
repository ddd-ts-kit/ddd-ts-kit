import { closingBracket } from '../../../check/text/closing-bracket';
import { blockAfter } from '../../../source-text';
import type { Span } from '../../../source-text/span';

const EVENT_CLASS = /(?<![\w$.])extends\s+NamedDomainEvent\s*\(/g;

/** The body of each class of a blanked source that extends `NamedDomainEvent(...)`, braces included. */
export function eventClassBodies(code: string): Span[] {
  return [...code.matchAll(EVENT_CLASS)].flatMap((extended) => {
    const named = closingBracket(code, extended.index + extended[0].length - 1);
    const start = named === undefined ? undefined : blockAfter(code, named + 1);
    const end = start === undefined ? undefined : closingBracket(code, start);

    return start === undefined || end === undefined ? [] : [{ start, end }];
  });
}
