import { aliasRoots } from '@ddd-ts-kit/architecture';
import type { Config } from '../config';
import { directoryAlias } from './directory-alias';

/** The alias of the directory of a bounded context, without a final slash. */
export function contextAlias(config: Config, context: string): string {
  return `${directoryAlias(aliasRoots(config), config.contextsDir)}/${context}`;
}
