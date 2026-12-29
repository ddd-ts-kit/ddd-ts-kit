import type { Scan } from '../check/scan/scan';
import type { Role } from './role';

/** One source file of a surveyed project, read once. */
export interface Source {
  readonly file: string;
  readonly scan: Scan;
  /** The directory of the module that holds it, when one does. */
  readonly module: string | undefined;
  readonly role: Role | undefined;
  readonly imports: readonly SourceImport[];
}

export interface SourceImport {
  readonly specifier: string;
  readonly line: number;
  /** The file of the project it names; undefined for a package, and for a path that leads to no file read. */
  readonly target: string | undefined;
}
