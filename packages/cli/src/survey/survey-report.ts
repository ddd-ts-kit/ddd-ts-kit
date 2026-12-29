import type { SurveyFinding } from './survey-finding';

/** What `survey` read of a project, what it recognised in it, and where its boundaries leak. */
export interface SurveyReport {
  /** The directory surveyed, from the working directory. */
  readonly directory: string;
  /** How many source files were read: specs, declarations and generated files are left out. */
  readonly files: number;
  readonly modules: readonly SurveyedModule[];
  /** How many files were recognised in each part. */
  readonly recognised: {
    readonly domain: number;
    readonly application: number;
    /** Files of no layer whose name says they hold use cases: `*.service.ts`. */
    readonly services: number;
    /** The outer layers and the ports. */
    readonly outer: number;
    /** Files whose path says nothing of their part: they are judged as members of their module alone. */
    readonly unknown: number;
  };
  /** What could not be judged, and why: no finding there says nothing of the project. */
  readonly notJudged: readonly string[];
  readonly findings: readonly SurveyFinding[];
}

interface SurveyedModule {
  /** The directory of the module, from the directory surveyed. */
  readonly directory: string;
  readonly files: number;
}
