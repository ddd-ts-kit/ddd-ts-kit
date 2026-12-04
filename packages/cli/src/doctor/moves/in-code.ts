import type { Places } from './places';
import type { ProjectSource } from './project-source';

/**
 * Each place the code of a source matches `pattern`, a global one. `word` is a text every such
 * source holds: the others are not scanned. A comment or a string that names the form is no place.
 */
export function inCode(
  word: string,
  pattern: RegExp,
  concerned: (source: ProjectSource) => boolean = () => true,
): Places {
  return ({ sources }) =>
    sources
      .filter((source) => source.text.includes(word) && concerned(source))
      .flatMap((source) => [...source.code.matchAll(pattern)].map(({ index }) => source.at(index)));
}
