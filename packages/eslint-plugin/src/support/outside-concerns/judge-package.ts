import { type InnerLayer, outerEntry } from '@ddd-ts-kit/architecture';
import { outsideConcern } from './outside-concern';

/** A package imported by an inner layer: its name and the entry written in the import. */
export interface ImportedPackage {
  readonly name: string;
  readonly specifier: string;
}

export interface PackageJudgment {
  readonly messageId: 'outsideConcern' | 'entry' | 'package';
  readonly data: Readonly<Record<string, string>>;
}

const IMPORTERS: Readonly<Record<InnerLayer, string>> = {
  domain: 'The domain',
  application: 'The application layer',
};

/**
 * What a file of an inner layer is told about a package it imports: an outside concern whatever
 * the allow-list says, a package outside the list, an entry of an allowed one for an outer layer.
 */
export function judgePackage(
  layer: InnerLayer,
  { name, specifier }: ImportedPackage,
  allowed: readonly string[],
): PackageJudgment | undefined {
  const importer = IMPORTERS[layer];
  const concern = outsideConcern(name);

  if (concern !== undefined) {
    return { messageId: 'outsideConcern', data: { importer, specifier, ...concern } };
  }

  if (!allowed.includes(name)) {
    return { messageId: 'package', data: { name } };
  }

  const what = outerEntry(layer, specifier, allowed);

  return what === undefined ? undefined : { messageId: 'entry', data: { importer, specifier, what, name } };
}
