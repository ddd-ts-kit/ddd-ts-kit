import { closingBracket } from '../../check/text/closing-bracket';
import { partsBetween } from '../../source-text/parts-between';
import type { ProjectSource } from './project-source';

/** One call read in the code of a source: where it stands, and what it writes between its parentheses, whole and argument by argument. */
export interface Call {
  readonly at: number;
  readonly written: string;
  readonly arguments: readonly string[];
}

/** The calls of `callee` a source writes, those whose parenthesis never closes left out. */
export function callsOf(source: ProjectSource, callee: RegExp): Call[] {
  return [...source.code.matchAll(callee)].flatMap((match) => {
    const open = match.index + match[0].length - 1;
    const close = closingBracket(source.code, open);

    return close === undefined
      ? []
      : [
          {
            at: match.index,
            written: source.code.slice(open + 1, close),
            arguments: partsBetween(source.code, open, close).map(({ start, end }) => source.code.slice(start, end)),
          },
        ];
  });
}
