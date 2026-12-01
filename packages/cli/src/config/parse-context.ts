import type { ContextConfig as ArchitectureContextConfig } from '@ddd-ts-kit/architecture';
import type { ContextConfig } from './config';
import { isRecord } from './values/is-record';
import { strings } from './values/strings';
import { text } from './values/text';

/** A context as the analyzers read it, with what the generators and the docs read of it besides. */
export function parseContext(read: ArchitectureContextConfig, value: unknown): ContextConfig {
  const raw = isRecord(value) ? value : {};

  return {
    ...read,
    deployable: raw['deployable'] === true,
    owners: strings(raw['owners'], []),
    ...(raw['tenancy'] === undefined ? {} : { tenancy: text(raw['tenancy'], '') }),
  };
}
