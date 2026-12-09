import type { CiConfig } from './config';
import { isRecord } from './values/is-record';
import { strings } from './values/strings';

/** Tolerant: an unknown extra is kept as written and a robot no project has is read as the default, and `config/valid` reports both. */
export function parseCi(value: unknown): CiConfig {
  const written = isRecord(value) ? value : {};

  return {
    extras: strings(written['extras'], []),
    updates: written['updates'] === 'renovate' ? 'renovate' : 'platform',
  };
}
