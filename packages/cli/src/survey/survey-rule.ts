/** The rules of the kit a survey reads an existing project for, in the order it prints them. */
export const SURVEY_RULES = [
  'context/no-cycle',
  'context/published-language-only',
  'layer/domain-purity',
  'purity/no-system-clock',
  'purity/no-ambient-randomness',
  'purity/no-environment',
] as const;

export type SurveyRule = (typeof SURVEY_RULES)[number];
