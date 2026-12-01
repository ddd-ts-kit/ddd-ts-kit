import type { ContextLocation, Layer } from '@ddd-ts-kit/architecture';
import type { SourceFile } from '../model/source-file';
import { inLayer } from './in-layer';

/** The place of a source of the production code of a context, when it is in one of the given layers. */
export function inLayers(file: SourceFile, layers: readonly Layer[]): ContextLocation | undefined {
  return layers.map((layer) => inLayer(file, layer)).find((location) => location !== undefined);
}
