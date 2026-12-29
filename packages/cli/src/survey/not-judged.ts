import type { Listing } from './listing';
import type { Source } from './source';

/** How many names a line of what was not judged gives. */
const NAMED = 3;

/** What a survey recognised, and how. */
interface Surveyed {
  readonly listing: Listing;
  readonly sources: readonly Source[];
  readonly modules: readonly string[];
  /** The folder of modules the caller named. */
  readonly given: string | undefined;
}

/** What a survey could not judge, each with its reason: a project it did not understand is not a clean one. */
export function notJudged({ listing, sources, modules, given }: Surveyed): string[] {
  return [
    ...(modules.length === 0 ? [boundaries(given)] : []),
    ...(sources.some(({ role }) => role === 'domain')
      ? []
      : ['the direction of the layers: no domain/ folder with another layer beside it was recognised']),
    ...businessCode(sources, modules),
    ...lostImports(sources),
    ...unread(listing),
  ];
}

function boundaries(given: string | undefined): string {
  return given === undefined
    ? 'the boundaries between modules: no folder of modules was recognised, name it with --modules <path>'
    : `the boundaries between modules: ${given} holds fewer than two`;
}

function businessCode(sources: readonly Source[], modules: readonly string[]): string[] {
  const business = sources.filter(({ role }) => role === 'domain' || role === 'application' || role === 'service');

  if (business.length === 0) {
    return ['the purity of the business code: no domain, use case nor *.service.ts was recognised'];
  }

  const opaque = modules.filter((module) => !business.some((source) => source.module === module));

  return opaque.length === 0
    ? []
    : [
        `the purity of ${counted(opaque.length, 'module')} without a domain, a use case nor a *.service.ts: ${some(opaque)}`,
      ];
}

/** The imports of the code that boundaries are about, which seem to stay in the project and lead to no file read. */
function lostImports(sources: readonly Source[]): string[] {
  const lost = sources
    .filter(({ module, role }) => module !== undefined || role === 'domain')
    .flatMap(({ file, imports }) =>
      imports.filter(({ isLost }) => isLost).map(({ specifier, line }) => `${specifier} (${file}:${line})`),
    );

  return lost.length === 0
    ? []
    : [`${counted(lost.length, 'import')} that no file read here nor any package.json explains: ${some(lost)}`];
}

function unread({ withJsx, repositories, refused }: Listing): string[] {
  return [
    ...(withJsx === 0 ? [] : [`${counted(withJsx, '.tsx file')}: files with JSX are not read`]),
    ...(repositories.length === 0
      ? []
      : [
          `${counted(repositories.length, 'nested git repository', 'nested git repositories')}, to survey apart: ${some(repositories)}`,
        ]),
    ...(refused.length === 0 ? [] : [`${counted(refused.length, 'path')} that cannot be opened: ${some(refused)}`]),
  ];
}

function counted(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

function some(names: readonly string[]): string {
  const left = names.length - NAMED;

  return `${names.slice(0, NAMED).join(', ')}${left > 0 ? ` and ${left} more` : ''}`;
}
