import { exists, read, walk, write } from '../helpers';

const ENTRY = /'@ddd-ts-kit\/kernel\/(?:application|infrastructure|event-sourcing|files|read-model|testing)'/g;
const PORT = /(?<![\w$])FileStaging,\s*/;

/** The TypeScript sources of a project the move reads, by their path from its root. */
export function kernelSources(root: string): string[] {
  return ['src', 'test', 'scripts']
    .filter((directory) => exists(root, directory))
    .flatMap((directory) => walk(root, directory))
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.d.ts') && !file.includes('/generated/'));
}

/**
 * The project as a version of the kit before the entries of the kernel wrote it: every name from
 * the root, and the staging of files one class, constructed under the name of the port of today.
 */
export function toEarlierKernel(root: string): void {
  for (const file of kernelSources(root)) {
    write(root, file, earlier(read(root, file)));
  }
}

function earlier(source: string): string {
  const constructs = source.includes('new StorageFileStaging(');
  const oneClass = constructs && PORT.test(source) ? source.replace(PORT, '') : source;

  return oneClass.replaceAll('StorageFileStaging', 'FileStaging').replace(ENTRY, "'@ddd-ts-kit/kernel'");
}
