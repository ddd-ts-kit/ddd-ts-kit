import fs from 'node:fs';
import path from 'node:path';
import { scan } from '../check/scan/scan';
import { layeredRoots } from './layered-roots';
import { pathMappings } from './path-mappings';
import { resolveTarget } from './resolve-target';
import { roleOf } from './role-of';
import type { Source } from './source';

/** Every file of a project read once: where it stands, and what it imports. */
export function readSources(root: string, files: readonly string[], modules: readonly string[]): Source[] {
  const named = { files: new Set(files), mappings: pathMappings(root, files) };
  const layered = layeredRoots(files);

  return files.map((file) => {
    const read = scan(fs.readFileSync(path.join(root, file), 'utf8'));
    const module = modules.find((directory) => file.startsWith(`${directory}/`));
    const place = module ?? layered.find((directory) => directory === '' || file.startsWith(`${directory}/`));

    return {
      file,
      scan: read,
      module,
      role: place === undefined ? roleOf(file, place) : roleOf(file, { root: place, isModule: module !== undefined }),
      imports: read.imports.map(({ specifier, line }) => ({
        specifier,
        line,
        target: resolveTarget(file, specifier, named),
      })),
    };
  });
}
