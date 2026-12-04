import type { SdkConfig as ArchitectureSdkConfig } from '@ddd-ts-kit/architecture';
import type { SdkConfig } from './config';
import { isRecord } from './values/is-record';

/** Tolerant: a key that is not an object generates no client, a wrong access is kept as written, and `config/valid` reports both. */
export function parseSdk(read: ArchitectureSdkConfig | undefined, value: unknown): SdkConfig | undefined {
  if (read === undefined || !isRecord(value)) {
    return undefined;
  }

  const access = value['access'];

  return { ...read, access: typeof access === 'string' ? access : undefined };
}
