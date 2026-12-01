import { isTestFile } from '../project/is-test-file';
import type { Location } from '../project/location';

/** A job file: `application/scheduling/*.job.ts` of a context, specs aside. */
export function isJobFile(file: string, location: Location): boolean {
  if (location.area !== 'context' || location.layer !== 'application' || isTestFile(file, location)) {
    return false;
  }

  return location.inside[0] === 'scheduling' && file.endsWith('.job.ts');
}
