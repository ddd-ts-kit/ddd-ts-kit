import fs from 'node:fs';
import path from 'node:path';
import { scan } from '../check/scan/scan';
import { configDirectories } from './config-directories';
import { layeredRoots } from './layered-roots';
import { leadsNowhere } from './leads-nowhere';
import { Manifests } from './manifests';
import { pathMappings } from './path-mappings';
import { resolveTarget } from './resolve-target';
import type { Role } from './role';
import { roleOf } from './role-of';
import type { Source } from './source';

/** Every file of a project read once: where it stands, and what it imports. */
export function readSources(root: string, files: readonly string[], modules: readonly string[]): Source[] {
  const directories = configDirectories(root, files);
  const manifests = Manifests.of(root, directories);
  const named = { files: new Set(files), mappings: pathMappings(root, directories) };
  const layered = layeredRoots(files);

  return files.map((file) => {
    const read = scan(fs.readFileSync(path.join(root, file), 'utf8'));
    const module = modules.find((directory) => file.startsWith(`${directory}/`));
    const role = roleIn(file, module, layered);

    return {
      file,
      scan: read,
      module,
      role: role === 'service' && manifests.isBrowser(file) ? undefined : role,
      imports: read.imports.map((imported) => {
        const target = resolveTarget(file, imported.specifier, named);

        return { ...imported, target, isLost: target === undefined && leadsNowhere(imported.specifier, manifests) };
      }),
    };
  });
}

function roleIn(file: string, module: string | undefined, layered: readonly string[]): Role | undefined {
  const root = module ?? layered.find((directory) => directory === '' || file.startsWith(`${directory}/`));

  return roleOf(file, root === undefined ? undefined : { root, isModule: module !== undefined });
}
