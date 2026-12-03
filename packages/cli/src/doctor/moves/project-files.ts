import type { Config } from '../../config';
import { projectSources } from '../../refusals/project-sources';
import { Workspace } from '../../workspace';
import { ProjectSource } from './project-source';

/** The files of a project as the moves read them: its config, its sources once, any other file by its path. */
export class ProjectFiles {
  private readonly ws: Workspace;

  private read: readonly ProjectSource[] | undefined;

  constructor(
    readonly root: string,
    readonly config: Config,
  ) {
    this.ws = new Workspace(root, false);
  }

  /** Every TypeScript file under the source root, `test/` and `scripts/`, as `kernel-entries` reads them. */
  get sources(): readonly ProjectSource[] {
    this.read ??= projectSources(this.ws, this.config, ['scripts']).map(
      (file) => new ProjectSource(file, this.ws.read(file) ?? ''),
    );

    return this.read;
  }

  /** The text of one file, by its path from the root; undefined when the project has none. */
  textOf(file: string): string | undefined {
    return this.ws.read(file);
  }

  /** The files directly inside a directory, each by its path from the root. */
  filesIn(directory: string): string[] {
    return this.ws.list(directory).map((name) => `${directory}/${name}`);
  }
}
