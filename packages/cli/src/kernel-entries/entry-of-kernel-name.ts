import { KERNEL_ENTRY_NAMES } from './kernel-entry-names';

const ENTRY_OF_NAME: ReadonlyMap<string, string> = new Map(
  Object.entries(KERNEL_ENTRY_NAMES).flatMap(([entry, names]) => names.map((name): [string, string] => [name, entry])),
);

/** The entry of the kernel that exports a name, as an import names it; undefined for a name the kernel does not export. */
export function entryOfKernelName(name: string): string | undefined {
  return ENTRY_OF_NAME.get(name);
}
