import { closingBracket } from '../../../check/text/closing-bracket';
import { lineOf } from '../../../source-text/line-of';
import { partsBetween } from '../../../source-text/parts-between';
import type { Span } from '../../../source-text/span';
import type { ProjectSource } from '../project-source';
import type { Rewrite } from '../rewrite';
import { edited, type Edit } from './edited';
import { eventClassBodies } from './event-class-bodies';
import { writtenAsCode } from './written-as-code';

const CONSTRUCTOR = /(?<![\w$.])constructor\s*\(/g;

const SUPER = /(?<![\w$.])super\s*\(/g;

/** A parameter that names what every event carries, whatever it says of it. */
const CARRIED = /^(?:[\w$]+\s+)*(aggregateId|occurredAt)(?![\w$])/;

/** The same as the kit of before wrote it, or as the kit of today reads it: its modifiers, then the type the base class takes. */
const AS_THE_BASE_TAKES_IT = /^((?:(?:public|readonly)\s+)*)(?:aggregateId\s*:\s*string|occurredAt\s*:\s*Date)$/;

const HANDED = 'aggregateId, occurredAt';

/** The two as a constructor may declare them, among its other parameters; the first order is the one the base class takes. */
const HANDED_IN_ORDER = 'aggregateId,occurredAt';
const ORDERS = [HANDED_IN_ORDER, 'occurredAt,aggregateId'];

/**
 * The constructor of each class that extends `NamedDomainEvent(...)`, as the base class of today
 * takes it: `aggregateId` and `occurredAt` are parameters and no longer properties, `super`
 * receives them, and a constructor that says nothing else is deleted. Written only where the two
 * are declared as the kit wrote them (`readonly aggregateId: string`, `readonly occurredAt: Date`)
 * and `super()` opens the body: any other constructor stays as it is.
 */
export const eventConstructor: Rewrite = (source) =>
  source.text.includes('NamedDomainEvent')
    ? edited(
        source.text,
        eventClassBodies(source.code).flatMap((classBody) => editsOf(source, classBody)),
      )
    : source.text;

/** A constructor read in the code: its keyword, its parameters between their parentheses, its body between its braces. */
interface Constructor {
  readonly start: number;
  readonly parameters: Span;
  readonly body: Span;
}

function editsOf(source: ProjectSource, classBody: Span): Edit[] {
  const former = formerIn(source.code, classBody);

  if (former === undefined) {
    return [];
  }

  return saysNothingElse(source, former) ? [deleted(source, classBody, former.declared)] : writtenInPlace(former);
}

/** The constructor of a class in the form of before, as the move reads it: what it declares of the two, and what it hands to `super`. */
interface Former {
  readonly declared: Constructor;
  readonly carried: Carried;
  readonly handed: Span;
  readonly handsNothing: boolean;
}

/** Undefined for a constructor the move cannot read, and for one already written for the kit of today: it is no place of the move, redundant or not. */
function formerIn(code: string, classBody: Span): Former | undefined {
  const declared = constructorIn(code, classBody);
  const carried = declared === undefined ? undefined : carriedBy(code, declared.parameters);
  const handed = declared === undefined ? undefined : handedToSuper(code, declared.body);

  if (declared === undefined || carried === undefined || handed === undefined) {
    return undefined;
  }

  const handsNothing = code.slice(handed.start, handed.end).trim() === '';

  return handsNothing || carried.modifiers.some((written) => written !== '')
    ? { declared, carried, handed, handsNothing }
    : undefined;
}

/** Whether a constructor declares the two alone and only hands them over, on lines of its own: what the base class does without it. */
function saysNothingElse(source: ProjectSource, { declared, carried, handed }: Former): boolean {
  return (
    carried.alone &&
    /^\s*\)\s*;?\s*$/.test(source.code.slice(handed.end, declared.body.end)) &&
    standsOnItsLines(source, declared)
  );
}

function writtenInPlace({ carried, handed, handsNothing }: Former): Edit[] {
  return [
    ...carried.at.map((start, index) => ({ start, end: start + (carried.modifiers[index]?.length ?? 0), text: '' })),
    ...(handsNothing ? [{ ...handed, text: HANDED }] : []),
  ].filter(({ start, end, text }) => end > start || text !== '');
}

/** How a constructor declares the two every event carries: where each starts, the modifiers before it, and whether they are its only parameters, in the order the base class takes. */
interface Carried {
  readonly at: readonly number[];
  readonly modifiers: readonly string[];
  readonly alone: boolean;
}

/** The two as the parameters of a constructor declare them; undefined unless it declares each once, as the base class takes it. */
function carriedBy(code: string, parameters: Span): Carried | undefined {
  const parts = partsBetween(code, parameters.start, parameters.end);
  const carried = parts.filter((part) => CARRIED.test(code.slice(part.start, part.end)));
  const names = carried.map((part) => CARRIED.exec(code.slice(part.start, part.end))?.[1]).join();
  const modifiers = carried.flatMap((part) => AS_THE_BASE_TAKES_IT.exec(code.slice(part.start, part.end))?.[1] ?? []);

  return ORDERS.includes(names) && modifiers.length === carried.length
    ? { at: carried.map(({ start }) => start), modifiers, alone: parts.length === 2 && names === HANDED_IN_ORDER }
    : undefined;
}

/** The one constructor of a class; a class with none, or with overloads, has none to read. */
function constructorIn(code: string, classBody: Span): Constructor | undefined {
  const [found, ...others] = [...code.slice(classBody.start, classBody.end).matchAll(CONSTRUCTOR)];

  if (found === undefined || others.length > 0) {
    return undefined;
  }

  const start = classBody.start + found.index;
  const open = start + found[0].length - 1;
  const close = closingBracket(code, open);
  const opened = close === undefined ? null : /^\s*\{/.exec(code.slice(close + 1));
  const bodyStart = close === undefined || opened === null ? undefined : close + opened[0].length;
  const bodyEnd = bodyStart === undefined ? undefined : closingBracket(code, bodyStart);

  return close === undefined || bodyStart === undefined || bodyEnd === undefined
    ? undefined
    : { start, parameters: { start: open, end: close }, body: { start: bodyStart, end: bodyEnd } };
}

/**
 * What the one `super(...)` of a body receives, between its parentheses, when the call opens the
 * body and hands nothing or the two already: undefined for any other body.
 */
function handedToSuper(code: string, body: Span): Span | undefined {
  const [call, ...others] = [...code.slice(body.start, body.end).matchAll(SUPER)];

  if (call === undefined || others.length > 0 || code.slice(body.start + 1, body.start + call.index).trim() !== '') {
    return undefined;
  }

  const open = body.start + call.index + call[0].length - 1;
  const close = closingBracket(code, open);
  const written = close === undefined ? undefined : code.slice(open + 1, close).trim();

  return close === undefined || (written !== '' && written?.replace(/\s+/g, ' ') !== HANDED)
    ? undefined
    : { start: open + 1, end: close };
}

/** Whether the lines of a constructor hold it and nothing else, a modifier or a comment included: what may be deleted whole. */
function standsOnItsLines(source: ProjectSource, { start, body }: Constructor): boolean {
  const { text } = source;

  return (
    text.slice(lineOf(text, start).start, start).trim() === '' &&
    text.slice(body.end + 1, lineOf(text, body.end).end).trim() === '' &&
    writtenAsCode(source, start, body.end + 1)
  );
}

/** The constructor taken out with its lines and the blank line that set it apart; a class it leaves empty is written `{}`. */
function deleted({ text }: ProjectSource, classBody: Span, { start, body }: Constructor): Edit {
  const from = lineOf(text, start).start;
  const to = Math.min(lineOf(text, body.end).end + 1, classBody.end);
  const before = text.slice(classBody.start + 1, from);
  const after = text.slice(to, classBody.end);

  if (`${before}${after}`.trim() === '') {
    return { start: classBody.start, end: classBody.end + 1, text: '{}' };
  }

  const blankAfter = /^[ \t]*\r?\n/.exec(after);

  if (blankAfter !== null) {
    return { start: from, end: to + blankAfter[0].length, text: '' };
  }

  // The last member takes the blank line before it along; before another member, that line still sets the two apart.
  const blankBefore = after.trim() === '' ? /\n[ \t]*\r?\n$/.exec(before) : null;

  return { start: blankBefore === null ? from : from - (blankBefore[0].length - 1), end: to, text: '' };
}
