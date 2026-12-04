import type { Places } from './places';

/** Each string of one of `values` that the code gives to what `given` ends on: `startFrom: 'earliest'`. */
export function inStrings(word: string, values: readonly string[], given: RegExp): Places {
  return ({ sources }) =>
    sources
      .filter((source) => source.text.includes(word))
      .flatMap((source) =>
        source.strings
          .filter(({ value, start }) => values.includes(value) && given.test(source.code.slice(0, start)))
          .map(({ start }) => source.at(start)),
      );
}
