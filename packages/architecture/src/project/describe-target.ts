import type { ImportTarget } from './import-target';

/** How a finding names what an import reaches: a package, the layer of a context, an area of the project, or the file. */
export function describeTarget(target: ImportTarget): string {
  if (target.kind !== 'file') {
    return `"${target.name}"`;
  }

  const { location } = target;

  if (location.area === 'context') {
    return `${location.context}/${location.layer === 'module' ? 'module file' : location.layer}`;
  }

  return location.area === 'other' ? target.path : location.area;
}
