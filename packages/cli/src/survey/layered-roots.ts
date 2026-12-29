import { layerNamed } from './layer-named';

/** The directories that hold a `domain/` and another layer, the deepest first: a project, or an application of it, cut in layers. */
export function layeredRoots(files: readonly string[]): string[] {
  const children = new Map<string, Set<string | undefined>>();

  for (const file of files) {
    const parts = file.split('/').slice(0, -1);

    parts.forEach((part, at) => {
      const parent = parts.slice(0, at).join('/');

      children.set(parent, (children.get(parent) ?? new Set()).add(layerNamed(part)));
    });
  }

  return [...children]
    .filter(([, layers]) => layers.has('domain') && [...layers].filter((layer) => layer !== undefined).length > 1)
    .map(([directory]) => directory)
    .sort((one, other) => other.length - one.length);
}
