import { isTestFile } from '../project/is-test-file';
import type { Location } from '../project/location';

/** `application/background/*.background-job.ts` of a context, specs aside. */
export function isBackgroundJobFile(file: string, location: Location): boolean {
  if (location.area !== 'context' || location.layer !== 'application' || isTestFile(file, location)) {
    return false;
  }

  return location.inside[0] === 'background' && file.endsWith('.background-job.ts');
}
