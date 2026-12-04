import fs from 'node:fs';

/** The text of a file on disk, byte for byte; undefined when none is there, or when what stands there is no file. */
export function textOnDisk(absolute: string): string | undefined {
  try {
    return fs.readFileSync(absolute, 'utf8');
  } catch {
    return undefined;
  }
}
