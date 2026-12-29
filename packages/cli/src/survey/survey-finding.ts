import type { SurveyRule } from './survey-rule';

/** One place of a surveyed project where a boundary leaks. */
export interface SurveyFinding {
  /** The rule of the kit that would refuse it in a project the kit holds. */
  readonly rule: SurveyRule;
  readonly file: string;
  readonly line: number;
  readonly message: string;
}
