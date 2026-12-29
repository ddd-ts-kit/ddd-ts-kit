import { builtinModules } from 'node:module';
import type { Manifests } from './manifests';

/** How projects start an alias of their own: `@/`, `~/`, `#name`, `$name`, `src/`. No package is named so. */
const ALIAS = /^(?:[@~]\/|[~#$]|src\/)/;
const PACKAGE = /^(?:@[^/]+\/)?[^/]+/;
const BUILTINS = new Set(builtinModules);

/**
 * Whether an import that names no file read is likely one of the project all the same: an alias no
 * config read declares, or another package of the repository. What crosses there is not judged.
 */
export function leadsNowhere(specifier: string, manifests: Manifests): boolean {
  // `node:fs`, `bun:test`, `virtual:routes`: a runtime or a bundler answers it.
  if (specifier.startsWith('.') || specifier.includes(':')) {
    return false;
  }

  const name = PACKAGE.exec(specifier)?.[0] ?? specifier;

  return ALIAS.test(specifier) || (!BUILTINS.has(name) && !manifests.installs(name));
}
