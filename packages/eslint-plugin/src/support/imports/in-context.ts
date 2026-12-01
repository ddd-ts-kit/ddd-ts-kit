import type { ContextLocation } from '@ddd-ts-kit/architecture';
import type { LintedFile } from '../../project/linted-file';

export function inContext(file: LintedFile): ContextLocation | undefined {
  return file.location.area === 'context' ? file.location : undefined;
}
