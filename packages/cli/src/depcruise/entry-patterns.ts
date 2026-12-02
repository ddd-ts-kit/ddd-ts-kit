import { escapePattern } from './escape-pattern';

/**
 * An entry of a package of the kit (`@ddd-ts-kit/kernel/testing`) as resolved in node_modules,
 * where the entry `<name>` of a package of the kit is its file `dist/<name>`, or as written when
 * the package is not installed.
 */
export function entryPatterns(entries: readonly string[]): string[] {
  return entries.flatMap((entry) => {
    const [scope, name, ...below] = entry.split('/');
    const packageName = escapePattern(`${scope}/${name}`);
    const file = escapePattern(below.join('/'));

    return [`(^|/)node_modules/${packageName}/dist/${file}\\.`, `^${escapePattern(entry)}(/|$)`];
  });
}
