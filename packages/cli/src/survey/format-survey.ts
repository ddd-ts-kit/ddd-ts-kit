import type { SurveyFinding } from './survey-finding';
import type { SurveyReport } from './survey-report';
import { SURVEY_RULES, type SurveyRule } from './survey-rule';

/** How many findings of one rule are printed unless all are asked for: enough to go and see. */
const SHOWN = 5;
const MODULES_SHOWN = 8;

const TITLES: Readonly<Record<SurveyRule, string>> = {
  'context/no-cycle': 'Modules that need each other',
  'context/published-language-only': 'Imports of the model or the storage of another module',
  'layer/domain-purity': 'Imports of the domain that lead outwards',
  'purity/no-system-clock': 'Business code that reads the clock',
  'purity/no-ambient-randomness': 'Business code that draws a random value',
  'purity/no-environment': 'Business code that reaches the outside world',
};

/** `survey` for a reader: what was recognised, the findings by rule, what was not judged, and where to go next. */
export function formatSurvey(report: SurveyReport, all: boolean): string {
  const byRule = SURVEY_RULES.map((rule) => ({ rule, found: report.findings.filter((one) => one.rule === rule) }));

  const sections = byRule
    .filter(({ found }) => found.length > 0)
    .map(({ rule, found }) => sectionOf(rule, found, all ? found.length : SHOWN));

  return [recognisedIn(report), ...sections, ...unjudged(report), verdictOf(report)].join('\n\n');
}

function recognisedIn({ files, directory, modules, recognised }: SurveyReport): string {
  const { domain, application, services, outer, unknown } = recognised;

  return [
    `${plural(files, 'source file')} read${directory === '.' ? '' : ` in ${directory}`}.`,
    ...(modules.length === 0 ? [] : [`  ${modules.length} modules: ${namesOf(modules)}`]),
    `  business code: ${plural(domain, 'file')} of domain, ${application} of application, ${plural(services, 'service')} outside any layer`,
    `  the rest: ${plural(outer, 'file')} of outer layers and ports, ${unknown} whose path does not say what they are`,
  ].join('\n');
}

function namesOf(modules: SurveyReport['modules']): string {
  const left = modules.length - MODULES_SHOWN;
  const names = modules.slice(0, MODULES_SHOWN).map(({ directory, files }) => `${directory} (${files})`);

  return `${names.join(', ')}${left > 0 ? ` and ${left} more` : ''}`;
}

function sectionOf(rule: SurveyRule, found: readonly SurveyFinding[], shown: number): string {
  const left = found.length - shown;

  return [
    `${TITLES[rule]}: ${found.length}  (${rule})`,
    ...found.slice(0, shown).map(({ file, line, message }) => `  ${file}:${line}  ${message}`),
    ...(left > 0 ? [`  and ${left} more (--all)`] : []),
  ].join('\n');
}

function unjudged({ notJudged }: SurveyReport): string[] {
  return notJudged.length === 0 ? [] : [['Not judged:', ...notJudged.map((what) => `  ${what}`)].join('\n')];
}

function verdictOf({ findings, notJudged }: SurveyReport): string {
  if (findings.length > 0) {
    return `${plural(findings.length, 'finding')}. Why a rule exists, with an example: ddd-ts-kit explain <rule>.`;
  }

  return notJudged.length === 0
    ? 'No leak found by these rules in the parts recognised.'
    : 'No leak found in what could be judged, which says nothing of the rest.';
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}
