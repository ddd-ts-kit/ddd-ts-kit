import type { MovedNames } from './moved-names';
import { namesFromTheirEntries } from './names-from-their-entries';
import { rootNamedOtherwise } from './root-named-otherwise';
import { withAugmentationsInTheirEntry } from './with-augmentations-in-their-entry';
import { withRenamedConstructions } from './with-renamed-constructions';

/**
 * A source as the kernel of today reads it: a class that became a port constructed under the
 * name of its implementation, an augmentation declared on the entry of what it extends, and each
 * name taken from the entry that exports it. What names the root in another form is left, and said.
 */
export function toKernelEntries(source: string): MovedNames {
  const { text, moved, manual } = namesFromTheirEntries(
    withAugmentationsInTheirEntry(withRenamedConstructions(source)),
  );

  return { text, moved, manual: [...manual, ...rootNamedOtherwise(text)] };
}
