import { entriesOutside, type InnerLayer } from './entries-outside';

/**
 * What the entry `specifier` of an allowed package holds, when it belongs to a layer outside
 * `layer`: nothing for an entry of that layer, nor for one the allow-list names itself.
 */
export function outerEntry(layer: InnerLayer, specifier: string, allowed: readonly string[]): string | undefined {
  const entry = Object.entries(entriesOutside(layer)).find(
    ([name]) => specifier === name || specifier.startsWith(`${name}/`),
  );

  return entry === undefined || allowed.includes(entry[0]) ? undefined : entry[1];
}
