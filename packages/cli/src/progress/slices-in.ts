import type { Slice } from './slice';
import { placedSlicesIn } from './placed-slices-in';

/**
 * The rows of every slices table of a text, in its order: a plan may keep one table per milestone
 * or story, each under the same header. Undefined when the text has no such table. Reads the
 * slices file of the project as well as one version of it out of git.
 */
export function slicesIn(text: string): Slice[] | undefined {
  return placedSlicesIn(text)?.map(({ row }) => row);
}
