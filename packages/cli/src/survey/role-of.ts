import { type Layer, layerNamed } from './layer-named';
import type { Role } from './role';

/** The folders that are a layer only inside a module: at the root of a project `commands/` is a command line. */
const LAYER_OF_A_MODULE = /^(?:commands|queries)$/;

const PORT = /(?:[.-]port|\.interface)\.ts$/;
const EDGE = /[.-](?:controller|resolver)\.ts$|(?:Controller|Resolver)\.ts$/;
const USE_CASE = /\.use-?case\.ts$|UseCase\.ts$/;
const SERVICE = /\.service\.ts$|Service\.ts$/;

/** A service that reads the outside world by trade: configuration, logs, time. */
const TECHNICAL =
  /(?:^|[/.-])(?:config|configuration|env|environment|logger|logging|clock|time|crypto|hash)(?:[.-]service|service)\.ts$/i;

/** Where a file stands: `root` is the directory its layers are read from, a module or a folder that holds layers. */
interface Place {
  readonly root: string;
  readonly isModule: boolean;
}

/** The role of a file, read from its path: the first layer it is under, then its suffix when it says more. */
export function roleOf(file: string, place: Place | undefined): Role | undefined {
  const layer = place === undefined ? outerLayerOf(file) : layerUnder(file, place);

  if (layer === 'domain') {
    return layer;
  }

  if (EDGE.test(file)) {
    return 'presentation';
  }

  if (PORT.test(file)) {
    return 'port';
  }

  return layer ?? businessRoleOf(file);
}

function layerUnder(file: string, { root, isModule }: Place): Layer | undefined {
  return foldersOf(file.slice(root === '' ? 0 : root.length + 1))
    .map((folder) => (isModule && LAYER_OF_A_MODULE.test(folder) ? 'application' : layerNamed(folder)))
    .find((layer) => layer !== undefined);
}

/** What is shared around the modules, `shared/infrastructure/`, is an outer layer to every domain; no domain is read from there. */
function outerLayerOf(file: string): Layer | undefined {
  return foldersOf(file)
    .map(layerNamed)
    .find((layer) => layer === 'infrastructure' || layer === 'presentation');
}

function businessRoleOf(file: string): Role | undefined {
  if (USE_CASE.test(file)) {
    return 'application';
  }

  return SERVICE.test(file) && !TECHNICAL.test(file) ? 'service' : undefined;
}

function foldersOf(file: string): string[] {
  return file.split('/').slice(0, -1);
}
