import { betweenModules } from './between-modules';
import { domainOutwards } from './domain-outwards';
import { findModules } from './find-modules';
import { impureCode } from './impure-code';
import type { Listing } from './listing';
import { notJudged } from './not-judged';
import { readSources } from './read-sources';
import type { Role } from './role';
import type { Source } from './source';
import type { SurveyReport } from './survey-report';

interface Surveyed {
  readonly root: string;
  /** The directory as the caller names it. */
  readonly directory: string;
  readonly listing: Listing;
  /** The folder that holds the modules, from the root, when the caller says it. */
  readonly modules?: string;
}

/** Reads a project as it is, with no config, and says where its boundaries leak and what it could not judge. */
export function surveyProject({ root, directory, listing, modules: given }: Surveyed): SurveyReport {
  const modules = findModules(listing.sources, given);
  const sources = readSources(root, listing.sources, modules);

  return {
    directory,
    files: sources.length,
    modules: modules.map((module) => ({
      directory: module,
      files: sources.filter((source) => source.module === module).length,
    })),
    recognised: {
      domain: countOf(sources, ['domain']),
      application: countOf(sources, ['application']),
      services: countOf(sources, ['service']),
      outer: countOf(sources, ['infrastructure', 'presentation', 'port']),
      unknown: countOf(sources, [undefined]),
    },
    notJudged: notJudged({ listing, sources, modules, given }),
    findings: [...betweenModules(sources), ...domainOutwards(sources), ...impureCode(sources)],
  };
}

function countOf(sources: readonly Source[], roles: readonly (Role | undefined)[]): number {
  return sources.filter(({ role }) => roles.includes(role)).length;
}
