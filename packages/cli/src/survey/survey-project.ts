import { betweenModules } from './between-modules';
import { domainOutwards } from './domain-outwards';
import { findModules } from './find-modules';
import { impureCode } from './impure-code';
import { listSources } from './list-sources';
import { readSources } from './read-sources';
import type { Role } from './role';
import type { Source } from './source';
import type { SurveyReport } from './survey-report';

interface Surveyed {
  readonly root: string;
  /** The directory as the caller names it. */
  readonly directory: string;
  /** The folder that holds the modules, from the root, when the caller says it. */
  readonly modules?: string;
}

/** Reads a project as it is, with no config, and says where its boundaries leak and what it could not judge. */
export function surveyProject({ root, directory, modules: given }: Surveyed): SurveyReport {
  const files = listSources(root);
  const modules = findModules(files, given);
  const sources = readSources(root, files, modules);

  const recognised = {
    domain: countOf(sources, 'domain'),
    application: countOf(sources, 'application'),
    services: countOf(sources, 'service'),
  };

  return {
    directory,
    files: files.length,
    modules: modules.map((module) => ({
      directory: module,
      files: sources.filter((source) => source.module === module).length,
    })),
    recognised,
    notJudged: notJudged(modules, recognised),
    findings: [...betweenModules(sources), ...domainOutwards(sources), ...impureCode(sources)],
  };
}

function countOf(sources: readonly Source[], role: Role): number {
  return sources.filter((source) => source.role === role).length;
}

function notJudged(modules: readonly string[], recognised: SurveyReport['recognised']): string[] {
  const { domain, application, services } = recognised;

  return [
    ...(modules.length === 0
      ? ['the boundaries between modules: no folder of modules was recognised, name it with --modules <path>']
      : []),
    ...(domain === 0 ? ['the direction of the layers: no domain/ folder was recognised'] : []),
    ...(domain + application + services === 0
      ? ['the purity of the business code: no domain, use case nor *.service.ts was recognised']
      : []),
  ];
}
