/** What stands beside `domain/` in a project cut in layers. */
const BESIDE_THE_DOMAIN = /^(?:application|use-?cases|infrastructure|infra|presentation)$/i;

/** The directories that hold a `domain/` and another layer, the deepest first: a project, or an application of it, cut in layers. */
export function layeredRoots(files: readonly string[]): string[] {
  const children = new Map<string, Set<string>>();

  for (const file of files) {
    const parts = file.split('/').slice(0, -1);

    parts.forEach((part, at) => {
      const parent = parts.slice(0, at).join('/');

      children.set(parent, (children.get(parent) ?? new Set()).add(part));
    });
  }

  return [...children]
    .filter(([, names]) => names.has('domain') && [...names].some((name) => BESIDE_THE_DOMAIN.test(name)))
    .map(([directory]) => directory)
    .sort((one, other) => other.length - one.length);
}
