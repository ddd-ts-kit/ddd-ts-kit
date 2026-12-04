import { type InnerLayer, outerEntry } from '@ddd-ts-kit/architecture';
import type { Flaw } from '../model/flaw';

const IMPORTERS: Readonly<Record<InnerLayer, string>> = {
  domain: 'The domain',
  application: 'The application layer',
};

const FIX =
  'Import it where it belongs: a port of the use cases in application/, an adapter or the wiring in infrastructure/ or src/platform, a test double in a test.';

/** A package imported by an inner layer: its name and the entry written in the import. */
interface ImportedPackage {
  readonly name: string;
  readonly specifier: string;
}

/**
 * What is wrong with `specifier`, an entry of the allowed package `name`, imported by a file of
 * `layer`: nothing, unless it reaches an entry of an outer layer the allow-list does not name.
 */
export function outerEntryFlaw(
  layer: InnerLayer,
  { name, specifier }: ImportedPackage,
  allowed: readonly string[],
): Flaw | undefined {
  const what = outerEntry(layer, specifier, allowed);

  if (what === undefined) {
    return undefined;
  }

  return {
    message: `${IMPORTERS[layer]} imports "${specifier}", ${what}: allowing "${name}" does not allow its entries for an outer layer, adapters, wiring and test doubles.`,
    fix: FIX,
  };
}
