/**
 * One thing a project lacks, or writes otherwise, compared with what this version of the kit
 * writes; or one its environment lacks to run it: `node`, `install` and `submodule` are the state
 * of one checkout, not of the project. `guidance` is a file written once for the team to own,
 * `import` a package of the kit whose names moved to other entries, `move` a step a version
 * after the one the project leaves asks of it, found in its files (`doctor --since`).
 */
export interface DoctorFinding {
  readonly area:
    | 'script'
    | 'package'
    | 'permission'
    | 'hook'
    | 'guidance'
    | 'folder'
    | 'import'
    | 'move'
    | 'node'
    | 'install'
    | 'submodule'
    | 'override'
    | 'install-script';
  readonly name: string;
  /**
   * `not installed`: a git hook this clone lacks, or a package of the kit node_modules lacks.
   * `unsupported`: a running Node outside `engines.node`. `outdated`: node_modules installed
   * before the lockfile last changed. `flat`: files of the platform generated before their folders.
   * `no longer needed`: an override of a version its dependency now asks for itself.
   * `from the root`: names the sources take from the root of a package that exports them from an entry.
   * `no longer compiles`: a form of an earlier version the compiler refuses. `left to do`: one it
   * accepts, which nothing but the changelog tells the project to change.
   */
  readonly problem:
    | 'missing'
    | 'other version'
    | 'written otherwise'
    | 'not installed'
    | 'unsupported'
    | 'outdated'
    | 'not initialised'
    | 'flat'
    | 'from the root'
    | 'no longer compiles'
    | 'left to do'
    | 'no longer needed';
  /** What this version writes, or what the project asks of its environment. */
  readonly expected: string;
  /** What the project has, when it has something. */
  readonly found?: string;
  /** Of a move: the version that asks it. */
  readonly version?: string;
  /** Of a move: every place found, as `file:line` or as a file. */
  readonly places?: readonly string[];
  /** Of a move `apply-moves` knows a rewrite for: how many of its places the command makes, the others being left to a person. */
  readonly rewritable?: number;
}
