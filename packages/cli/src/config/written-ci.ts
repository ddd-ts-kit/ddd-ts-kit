import type { Config } from './config';

/** Written once the pipeline has an extra job, or a robot that is not the one of its platform. */
export function writtenCi({ extras, updates }: Config['ci']): Record<string, unknown> {
  if (extras.length === 0 && updates === 'platform') {
    return {};
  }

  return { ci: { ...(extras.length > 0 ? { extras } : {}), ...(updates === 'platform' ? {} : { updates }) } };
}
