import type { ContextLocation, Layer } from '@ddd-ts-kit/architecture';
import type { LintedFile } from '../../project/linted-file';

export function inLayer(file: LintedFile, layer: Layer): ContextLocation | undefined {
  return file.location.area === 'context' && file.location.layer === layer && !file.isTest ? file.location : undefined;
}
