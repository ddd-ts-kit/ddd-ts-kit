import { closingBracket } from '../../../check/text/closing-bracket';
import { escapeRegExp } from '../../../check/text/escape-reg-exp';
import { partsBetween } from '../../../source-text/parts-between';
import type { Span } from '../../../source-text/span';
import type { ProjectSource } from '../project-source';
import type { Rewrite } from '../rewrite';
import { edited, type Edit } from './edited';
import { enclosingBlock } from './enclosing-block';
import { NamedImport } from './named-import';
import { writtenAsCode } from './written-as-code';

const REBUILT = /(?<![\w$.])const\s+([\w$]+)\s*=\s*(?=[\w$.]+\.rehydrate\s*\()/g;

const REHYDRATE = /^[\w$.]+\.rehydrate\s*\(/;

/** What opens the method of a mapper that rebuilds: its one parameter is the row. */
const TO_DOMAIN = /^toDomain\s*\(\s*([\w$]+)\s*(?::[^(),]*)?\)\s*(?::[^{}=]*)?$/;

/** How a statement ends and the next one starts: on another line, with or without a semicolon. */
const NEXT = '[ \\t]*;?[ \\t]*(?:\\r?\\n[ \\t]*)+';

const LOADED_AT = new NamedImport('loadedAt', '@ddd-ts-kit/kernel/infrastructure');
const AGGREGATE_MAPPER = new NamedImport('aggregateMapper', '@ddd-ts-kit/kernel/infrastructure');

/**
 * The version written into an aggregate just rebuilt, in the one form that reads without a doubt:
 * three statements that follow each other, `const loaded = Invoice.rehydrate(...);`,
 * `loaded.version = row.version;` and `return loaded;`. They become
 * `return loadedAt(Invoice.rehydrate(...), row.version);`, or, in the mapper the generators wrote
 * (an object of `toDomain(row)` and `toRow` alone, given to a `const`), the object is wrapped in
 * `aggregateMapper({ .. })` and `toDomain` returns `Invoice.rehydrate(...)`. A version written
 * anywhere else (after a save, on an aggregate built elsewhere, from a computed value) stays.
 */
export const loadedVersion: Rewrite = (source) => {
  if (!source.text.includes('.version') || !source.text.includes('.rehydrate')) {
    return source.text;
  }

  const moves = [...source.code.matchAll(REBUILT)]
    .flatMap((rebuilt) => moveOf(source, rebuilt) ?? [])
    .filter(({ calls }) => calls.fits(source.text));

  return moves.reduce(
    (text, { calls }) => calls.importedBy(text),
    edited(
      source.text,
      moves.flatMap(({ edits }) => edits),
    ),
  );
};

/** The edits of one aggregate rebuilt, and the function of the kit they call. */
interface Move {
  readonly edits: readonly Edit[];
  readonly calls: NamedImport;
}

/** The three statements read in the code: where they stand, the call that rebuilds, and the version it is given. */
interface Loaded extends Span {
  readonly rehydrated: string;
  readonly version: string;
  readonly semicolon: string;
}

function moveOf(source: ProjectSource, rebuilt: RegExpExecArray): Move | undefined {
  const loaded = loadedBy(source, rebuilt);

  if (loaded === undefined) {
    return undefined;
  }

  const mapper = generatedMapper(source, loaded);
  const { start, end, rehydrated, version, semicolon } = loaded;

  return mapper === undefined
    ? { edits: [{ start, end, text: `return loadedAt(${rehydrated}, ${version})${semicolon}` }], calls: LOADED_AT }
    : {
        edits: [
          { start: mapper.start, end: mapper.start + 1, text: 'aggregateMapper({' },
          { start, end, text: `return ${rehydrated}${semicolon}` },
          { start: mapper.end, end: mapper.end + 1, text: '})' },
        ],
        calls: AGGREGATE_MAPPER,
      };
}

function loadedBy(source: ProjectSource, rebuilt: RegExpExecArray): Loaded | undefined {
  const [declared, aggregate = ''] = rebuilt;
  const from = rebuilt.index + declared.length;
  const called = REHYDRATE.exec(source.code.slice(from));
  const close = called === null ? undefined : closingBracket(source.code, from + called[0].length - 1);
  const rest = close === undefined ? null : versionedAndReturned(aggregate).exec(source.code.slice(close + 1));

  if (close === undefined || rest === null) {
    return undefined;
  }

  const end = close + 1 + rest[0].length;
  const [, version = '', semicolon = ''] = rest;

  return writtenAsCode(source, rebuilt.index, from) && writtenAsCode(source, close + 1, end)
    ? { start: rebuilt.index, end, rehydrated: source.text.slice(from, close + 1), version, semicolon }
    : undefined;
}

/** What follows the call that rebuilds: the version given to the aggregate, a name or a property, then the aggregate returned. */
function versionedAndReturned(aggregate: string): RegExp {
  const name = escapeRegExp(aggregate);
  const version = '((?:this\\.)?[\\w$]+(?:\\.[\\w$]+)*)';
  const ended = '(;?)(?=[ \\t]*(?:\\r?\\n|\\}|$))';

  return new RegExp(`^${NEXT}${name}\\.version[ \\t]*=[ \\t]*${version}${NEXT}return[ \\t]+${name}[ \\t]*${ended}`);
}

/**
 * The braces of the mapper the three statements are written in, when it is the one the generators
 * wrote: `toDomain(row)` holds them and reads the version of its row, and the object, given to a
 * `const` as it is, declares `toDomain` and `toRow` and nothing else.
 */
function generatedMapper({ code }: ProjectSource, loaded: Loaded): Span | undefined {
  const method = enclosingBlock(code, loaded.start);
  const mapper = method === undefined ? undefined : enclosingBlock(code, method.start);

  if (method === undefined || mapper === undefined) {
    return undefined;
  }

  const row = TO_DOMAIN.exec(code.slice(mapper.start + 1, method.start).trim())?.[1];

  return row !== undefined && loaded.version === `${row}.version` && isTheTwoDirectionsAlone(code, mapper)
    ? mapper
    : undefined;
}

/** Whether an object declares `toDomain` and `toRow` and nothing else, and is given to a `const` as it is. */
function isTheTwoDirectionsAlone(code: string, mapper: Span): boolean {
  const members = partsBetween(code, mapper.start, mapper.end).map(({ start, end }) => code.slice(start, end));

  return (
    members.length === 2 &&
    members.every((member) => /^to(?:Domain|Row)\s*\(/.test(member)) &&
    /(?<![\w$.])const\s+[\w$]+\s*=\s*$/.test(code.slice(0, mapper.start)) &&
    /^\s*;?\s*(?:\r?\n|$)/.test(code.slice(mapper.end + 1))
  );
}
