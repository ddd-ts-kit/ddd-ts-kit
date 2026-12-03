import { callsOf, type Call } from './calls-of';
import type { Places } from './places';

/** Each call of `callee`, a global pattern that ends on the parenthesis, whose arguments are what `written` recognises. */
export function inCalls(word: string, callee: RegExp, written: (call: Call) => boolean): Places {
  return ({ sources }) =>
    sources
      .filter((source) => source.text.includes(word))
      .flatMap((source) =>
        callsOf(source, callee)
          .filter(written)
          .map(({ at }) => source.at(at)),
      );
}
