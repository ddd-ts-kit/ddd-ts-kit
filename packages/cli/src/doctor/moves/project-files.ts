import path from 'node:path';
import type { Config } from '../../config';
import { projectSources } from '../../refusals/project-sources';
import { Workspace } from '../../workspace';
import { ProjectSource } from './project-source';

/** The files of a project as the moves read them: its config, its sources once, any other file by its path. */
export class ProjectFiles {
  private readonly ws: Workspace;

  private read: readonly ProjectSource[] | undefined;

  /** The files a move wrote, by their path, before anything is on disk: undefined for one it removed. */
  private moved: ReadonlyMap<string, string | undefined> = new Map();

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

  /**
   * The same project with some of its files written again, by their path, undefined for a file
   * removed: what a move finds once a rewrite is made, before anything is on disk.
   */
  rewritten(texts: ReadonlyMap<string, string | undefined>): ProjectFiles {
    const project = new ProjectFiles(this.root, this.config);

    project.moved = new Map([...this.moved, ...texts]);

    project.read = this.sources.map((source) => {
      const text = texts.get(source.file);

      return text === undefined ? source : new ProjectSource(source.file, text);
    });

    return project;
  }

  /** The text of one file, by its path from the root; undefined when the project has none. */
  textOf(file: string): string | undefined {
    return this.moved.has(file) ? this.moved.get(file) : this.ws.read(file);
  }

  /** The files directly inside a directory, each by its path from the root. */
  filesIn(directory: string): string[] {
    const written = [...this.moved.keys()].filter((file) => path.posix.dirname(file) === directory);
    const listed = this.ws.list(directory).map((name) => `${directory}/${name}`);

    return [...new Set([...listed, ...written])].filter((file) => this.textOf(file) !== undefined).sort();
  }
}
