import { closingBracket } from '../../../check/text/closing-bracket';
import { escapeRegExp } from '../../../check/text/escape-reg-exp';
import { isTestFile } from '../../../citations/is-test-file';
import type { Span } from '../../../source-text/span';
import type { ProjectSource } from '../project-source';
import type { Rewrite } from '../rewrite';
import { edited, type Edit } from './edited';
import { enclosingBlock } from './enclosing-block';
import { NamedImport } from './named-import';
import { writtenAsCode } from './written-as-code';

const PULLED = /\.pullEvents\s*\(\s*\)/g;

/** What a call is made on when the code names it plainly: `invoice`, `this.built`, `world.invoice`, spread or not; never a call, `?.` or `!`. */
const RECEIVER = /(?:(?<![\w$.])|(?<=\.\.\.))(?:this\.)?[\w$]+(?:\.[\w$]+)*$/;

const EXPECTED = /(?<![\w$.])expect\s*\(\s*$/;

const ASSERTION = /^expect\s*\(/;

const AWAITED = /(?<![\w$.])await(?![\w$])/;

const RECORDED_BY = new NamedImport('recordedBy', '@ddd-ts-kit/testing');
const WITHOUT_RECORDED_EVENTS = new NamedImport('withoutRecordedEvents', '@ddd-ts-kit/testing');
const TAKE_RECORDED_EVENTS = new NamedImport('takeRecordedEvents', '@ddd-ts-kit/kernel/infrastructure');

/**
 * Each `aggregate.pullEvents()` whose replacement the code around it decides. `pullEvents()` read
 * the events and emptied them; of the three functions that replace it, `recordedBy` reads and
 * leaves them, `withoutRecordedEvents` empties them and answers the aggregate, `takeRecordedEvents`
 * reads and empties them. So:
 *
 * - in a test file, `built.pullEvents();` followed by `return built;` is `return withoutRecordedEvents(built);`;
 * - in a test file, `expect(order.pullEvents())` is `expect(recordedBy(order))` where leaving the
 *   events changes nothing: `order` is declared in the block of the assertion, which calls
 *   `pullEvents()` on it nowhere else, and only assertions that await nothing follow to the end
 *   of that block, so that no save announces the events the assertion left;
 * - in a file of `infrastructure/` or of the platform that is no test, it is `takeRecordedEvents(aggregate)`.
 *
 * Anything else stays: `aggregate?.pullEvents()`, a call on what another call answers, a statement
 * that discards the events without returning the aggregate, a spec that reads the events twice.
 */
export const recordedEvents: Rewrite = (source) => {
  if (!source.text.includes('pullEvents')) {
    return source.text;
  }

  const moves = [...source.code.matchAll(PULLED)]
    .flatMap((pulled) => moveOf(source, pulled.index, pulled.index + pulled[0].length) ?? [])
    .filter(({ calls }) => calls.fits(source.text));

  return moves.reduce((text, { calls }) => calls.importedBy(text), edited(source.text, moves));
};

/** One call written again, and the function of the kit the new text calls. */
interface Move extends Edit {
  readonly calls: NamedImport;
}

/** One `receiver.pullEvents()` of a source: the whole call, and what it is called on. */
interface Pulled extends Span {
  readonly receiver: string;
}

function moveOf(source: ProjectSource, dot: number, end: number): Move | undefined {
  const receiver = RECEIVER.exec(source.code.slice(0, dot))?.[0];

  if (receiver === undefined) {
    return undefined;
  }

  const pulled: Pulled = { start: dot - receiver.length, end, receiver };

  if (isTestFile(source.file)) {
    return returnedWithoutEvents(source, pulled) ?? assertedAsRecorded(source, pulled);
  }

  return /(?:^|\/)(?:infrastructure|platform)\//.test(source.file)
    ? { ...pulled, text: `takeRecordedEvents(${receiver})`, calls: TAKE_RECORDED_EVENTS }
    : undefined;
}

/** `built.pullEvents();` then `return built;`, with nothing between them: what a builder wrote to hand over an aggregate that announces nothing. */
function returnedWithoutEvents(source: ProjectSource, { start, end, receiver }: Pulled): Move | undefined {
  const returned = new RegExp(
    `^[ \\t]*;?[ \\t]*(?:\\r?\\n[ \\t]*)+return[ \\t]+${escapeRegExp(receiver)}[ \\t]*(;?)(?=[ \\t]*(?:\\r?\\n|\\}|$))`,
  ).exec(source.code.slice(end));

  const opensAStatement = /(?:^|[;{}])$/.test(source.code.slice(0, start).trimEnd());

  return returned !== null && opensAStatement && writtenAsCode(source, end, end + returned[0].length)
    ? {
        start,
        end: end + returned[0].length,
        text: `return withoutRecordedEvents(${receiver})${returned[1] ?? ''}`,
        calls: WITHOUT_RECORDED_EVENTS,
      }
    : undefined;
}

/** `expect(order.pullEvents())`, where reading the events without emptying them asserts the same and changes nothing after it. */
function assertedAsRecorded(source: ProjectSource, pulled: Pulled): Move | undefined {
  const { code } = source;
  const { start, end, receiver } = pulled;
  const block = enclosingBlock(code, start);
  const closed = /^\s*\)/.exec(code.slice(end));

  if (block === undefined || closed === null || !EXPECTED.test(code.slice(0, start)) || receiver.includes('.')) {
    return undefined;
  }

  return isDeclaredIn(code, block, pulled) &&
    pullsIn(code, block, receiver) === 1 &&
    onlyAssertionsFollow(code, afterChain(code, end + closed[0].length), block.end) &&
    !AWAITED.test(code.slice(end, block.end))
    ? { start, end, text: `recordedBy(${receiver})`, calls: RECORDED_BY }
    : undefined;
}

/** Whether a block declares the aggregate itself, before the call: the events it recorded are those of that block. */
function isDeclaredIn(code: string, block: Span, { start, receiver }: Pulled): boolean {
  const declared = new RegExp(`(?<![\\w$.])(?:const|let)\\s+${escapeRegExp(receiver)}(?![\\w$])`, 'g');

  return [...code.slice(block.start, start).matchAll(declared)].some(
    ({ index }) => enclosingBlock(code, block.start + index)?.start === block.start,
  );
}

/** How many times a block calls `pullEvents` on the aggregate, in any form. */
function pullsIn(code: string, block: Span, receiver: string): number {
  const pulled = new RegExp(`(?<![\\w$.])${escapeRegExp(receiver)}\\s*[?!]?\\s*\\.\\s*pullEvents(?![\\w$])`, 'g');

  return code.slice(block.start, block.end).match(pulled)?.length ?? 0;
}

/** Whether a block holds, from an offset to its end, nothing but statements that open with `expect(`: nothing acts any more. */
function onlyAssertionsFollow(code: string, from: number, end: number): boolean {
  const at = from + (/^[\s;]*/.exec(code.slice(from, end))?.[0].length ?? 0);

  if (at >= end) {
    return true;
  }

  const assertion = ASSERTION.exec(code.slice(at, end));
  const close = assertion === null ? undefined : closingBracket(code, at + assertion[0].length - 1);

  return close !== undefined && close < end && onlyAssertionsFollow(code, afterChain(code, close + 1), end);
}

/** Where the chain an expression continues with ends: `.not`, `.toEqual([...])`, each member and each call of it. */
function afterChain(code: string, from: number): number {
  const member = /^\s*\.\s*[\w$]+\s*/.exec(code.slice(from));

  if (member === null) {
    return from;
  }

  const after = from + member[0].length;
  const close = code.charAt(after) === '(' ? closingBracket(code, after) : undefined;

  return afterChain(code, close === undefined ? after : close + 1);
}
