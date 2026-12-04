import { isRecord } from '../values/is-record';
import { text } from '../values/text';
import type { SdkConfig } from './config';
import { DEFAULT_SDK_NAME } from './default-sdk-name';

/** Tolerant: a key that is not an object asks for no client, and `config/valid` reports it. */
export function parseSdk(value: unknown): SdkConfig | undefined {
  return isRecord(value) ? { name: text(value['name'], DEFAULT_SDK_NAME) } : undefined;
}
