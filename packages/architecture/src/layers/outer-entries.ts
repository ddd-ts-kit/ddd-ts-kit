import { entriesOutside, type InnerLayer } from './entries-outside';

/**
 * The entries of the allowed packages a file of `layer` does not import: those of a layer outside
 * it, but the ones the allow-list names themselves. What a tool that reads no import, only a
 * resolved graph, is configured with.
 */
export function outerEntries(layer: InnerLayer, allowed: readonly string[]): string[] {
  return Object.keys(entriesOutside(layer)).filter(
    (entry) => !allowed.includes(entry) && allowed.some((name) => entry.startsWith(`${name}/`)),
  );
}
