const KERNEL = '@ddd-ts-kit/kernel';

/**
 * The entries of the kernel that hold each name once, its root among them: a spec of the kernel
 * keeps a name in exactly one of them. A project written before the entries still names every one
 * from the root, until `ddd-ts-kit kernel-entries` moves each to its own. The declarations entry
 * stands apart: its `Repository` is a decorator, not the port.
 */
const ENTRIES = [
  KERNEL,
  ...['application', 'infrastructure', 'event-sourcing', 'files', 'read-model', 'testing'].map(
    (entry) => `${KERNEL}/${entry}`,
  ),
];

/**
 * Whether a name imported from one specifier and from the other is one binding, whatever the
 * name: two entries of the kernel that share their names. Any two other modules that export one
 * name export two things, and nothing here chooses between them.
 */
export function shareOneBinding(left: string, right: string): boolean {
  return left !== right && ENTRIES.includes(left) && ENTRIES.includes(right);
}
