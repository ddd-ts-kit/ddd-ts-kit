import type { Role } from './role';

type Layer = Exclude<Role, 'port' | 'service'>;

/** The layer a folder is, by the names projects give it. */
const LAYERS: Readonly<Record<string, Layer>> = {
  domain: 'domain',
  application: 'application',
  'use-cases': 'application',
  usecases: 'application',
  infrastructure: 'infrastructure',
  infra: 'infrastructure',
  persistence: 'infrastructure',
  database: 'infrastructure',
  repositories: 'infrastructure',
  repos: 'infrastructure',
  presentation: 'presentation',
  controllers: 'presentation',
  http: 'presentation',
};

/** The folders that are a layer only inside a module: at the root of a project `commands/` is a command line. */
const LAYERS_OF_A_MODULE: Readonly<Record<string, Layer>> = { commands: 'application', queries: 'application' };

const PORT = /(?:[.-]port|\.interface)\.ts$/;
const EDGE = /[.-](?:controller|resolver)\.ts$|(?:Controller|Resolver)\.ts$/;
const SERVICE = /(?:\.service|\.use-?case)\.ts$|(?:Service|UseCase)\.ts$/;
/** A service that reads the outside world by trade: configuration, logs, time. */
const TECHNICAL = /(?:config|configuration|env|environment|logger|logging|clock|time|crypto|hash)[.-]?service\.ts$/i;

/** Where a file stands: `root` is the directory its layers are read from, a module or a folder that holds layers. */
interface Place {
  readonly root: string;
  readonly isModule: boolean;
}

/** The role of a file, read from its path: its suffix when it says more than its folder, then the first layer it is under. */
export function roleOf(file: string, place: Place | undefined): Role | undefined {
  const layer = place === undefined ? undefined : layerUnder(file, place);

  if (EDGE.test(file)) {
    return 'presentation';
  }

  if (layer !== 'domain' && PORT.test(file)) {
    return 'port';
  }

  return layer ?? (SERVICE.test(file) && !TECHNICAL.test(file) ? 'service' : undefined);
}

function layerUnder(file: string, { root, isModule }: Place): Layer | undefined {
  const folders = file
    .slice(root === '' ? 0 : root.length + 1)
    .split('/')
    .slice(0, -1);

  return folders.map((folder) => layerNamed(folder, isModule)).find((layer) => layer !== undefined);
}

function layerNamed(folder: string, isModule: boolean): Layer | undefined {
  const name = folder.replace(/[A-Z]/g, (letter, at: number) => `${at === 0 ? '' : '-'}${letter.toLowerCase()}`);

  if (Object.hasOwn(LAYERS, name)) {
    return LAYERS[name];
  }

  return isModule && Object.hasOwn(LAYERS_OF_A_MODULE, name) ? LAYERS_OF_A_MODULE[name] : undefined;
}
