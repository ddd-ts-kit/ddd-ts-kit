import { callsOf, type Call } from './calls-of';
import type { Places } from './places';
import type { ProjectSource } from './project-source';

/** The class a source takes from a package of the kit: a class of the project under the same name is not judged. */
const FROM_THE_KIT = /(?<![\w$])ConcurrencyError(?![\w$])[^;'"]*?\bfrom\s*['"]@ddd-ts-kit\//;

const CONSTRUCTED = /(?<![\w$.])new\s+ConcurrencyError\s*\(/g;

const HANDED_TO_SUPER = /(?<![\w$.])super\s*\(/g;

const CLASS = /(?<![\w$.])class(?![\w$])/g;

const EXTENDING = /(?<![\w$.])class\s+[\w$]+\s+extends\s+ConcurrencyError(?![\w$.<(])/g;

/**
 * Where a `ConcurrencyError` of the kit is built without its reason: `new ConcurrencyError(id)`
 * and `new ConcurrencyError(id, { cause })`, and the `super(...)` of a class that extends it,
 * read only in a source whose every class does, so that no other constructor is taken for it.
 */
export const concurrencyErrorReason: Places = ({ sources }) =>
  sources
    .filter(({ text }) => text.includes('ConcurrencyError') && FROM_THE_KIT.test(text))
    .flatMap((source) =>
      [...callsOf(source, CONSTRUCTED), ...superCallsOf(source)]
        .filter(withoutReason)
        .map(({ at }) => source.at(at))
        .sort(byLine),
    );

/** The calls of `super` of a source where each class extends `ConcurrencyError`: every one of them reaches its constructor. */
function superCallsOf(source: ProjectSource): Call[] {
  const extending = source.code.match(EXTENDING)?.length ?? 0;

  return extending > 0 && extending === source.code.match(CLASS)?.length ? callsOf(source, HANDED_TO_SUPER) : [];
}

/** The identifier alone, or the identifier and the options: the reason stands between them today. A spread hands over whatever it holds. */
function withoutReason({ arguments: given }: Call): boolean {
  const [first = '', second] = given;

  return !first.startsWith('...') && (given.length === 1 || second?.startsWith('{') === true);
}

function byLine(one: string, other: string): number {
  return lineOf(one) - lineOf(other);
}

function lineOf(place: string): number {
  return Number(place.slice(place.lastIndexOf(':') + 1));
}
