import { closingBracket } from '../../../check/text/closing-bracket';
import type { Span } from '../../../source-text/span';

/** The braces that hold an offset of a blanked source, the innermost ones, from the opening to the closing one; undefined at the top of a file. */
export function enclosingBlock(code: string, offset: number): Span | undefined {
  let closed = 0;

  for (let at = offset - 1; at >= 0; at -= 1) {
    const char = code.charAt(at);

    if (char === '}') {
      closed += 1;
    } else if (char === '{' && closed > 0) {
      closed -= 1;
    } else if (char === '{') {
      const end = closingBracket(code, at);

      return end === undefined ? undefined : { start: at, end };
    }
  }

  return undefined;
}
