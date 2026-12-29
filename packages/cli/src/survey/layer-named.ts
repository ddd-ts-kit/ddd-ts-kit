import type { Role } from './role';

export type Layer = Exclude<Role, 'port' | 'service'>;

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
  adapters: 'infrastructure',
  presentation: 'presentation',
  controllers: 'presentation',
  http: 'presentation',
};

/** The layer a folder of this name is anywhere in a project: `useCases` as `use-cases`. */
export function layerNamed(folder: string): Layer | undefined {
  const name = folder.replace(/(?<=[a-z])[A-Z]/g, (letter) => `-${letter}`).toLowerCase();

  return Object.hasOwn(LAYERS, name) ? LAYERS[name] : undefined;
}
