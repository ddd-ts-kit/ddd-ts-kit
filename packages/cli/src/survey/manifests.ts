import path from 'node:path';
import { readJsonFile } from './read-json-file';
import { recordOf } from './record-of';

const DEPENDENCIES = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
const BROWSER = ['react', 'vue', 'svelte', '@angular/core', 'solid-js', 'preact'];
const SERVER = ['express', 'fastify', 'koa', 'hono', '@nestjs/core', '@nestjs/common', '@hapi/hapi'];

/** A package.json of a project or above it. */
interface Manifest {
  readonly directory: string;
  readonly name: string | undefined;
  readonly dependencies: ReadonlySet<string>;
}

/** The package.json files that hold for a project, the closest to its sources first. */
export class Manifests {
  private constructor(private readonly all: readonly Manifest[]) {}

  static of(root: string, directories: readonly string[]): Manifests {
    return new Manifests(
      directories.flatMap((directory) => {
        const written = readJsonFile(path.join(root, directory, 'package.json'));

        return written === undefined ? [] : [manifestOf(directory, written)];
      }),
    );
  }

  /** Whether a package is one the project says it installs, and none of its own workspace. */
  installs(name: string): boolean {
    return (
      !this.all.some((manifest) => manifest.name === name) &&
      this.all.some(({ dependencies }) => dependencies.has(name) || dependencies.has(typesOf(name)))
    );
  }

  /** Whether a file belongs to a user interface: its package depends on a library of views and on no server. */
  isBrowser(file: string): boolean {
    const own = this.all.find(({ directory }) => isAbove(directory, file))?.dependencies;

    return own !== undefined && BROWSER.some((name) => own.has(name)) && !SERVER.some((name) => own.has(name));
  }
}

function manifestOf(directory: string, written: Record<string, unknown>): Manifest {
  return {
    directory,
    name: typeof written['name'] === 'string' ? written['name'] : undefined,
    dependencies: new Set(DEPENDENCIES.flatMap((group) => Object.keys(recordOf(written[group])))),
  };
}

/** The package that types another: `@types/express`, `@types/scope__name`. */
function typesOf(name: string): string {
  return `@types/${name.replace(/^@/, '').replace('/', '__')}`;
}

function isAbove(directory: string, file: string): boolean {
  return directory === '' || directory.startsWith('..') || file.startsWith(`${directory}/`);
}
