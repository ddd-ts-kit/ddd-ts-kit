import type { ContextLocation, Location } from '@ddd-ts-kit/architecture';

export function inContext(location: Location): location is ContextLocation {
  return location.area === 'context';
}
