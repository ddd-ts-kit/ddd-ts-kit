import type { Places } from './places';

/** The scripts that only ran another one, each with the script that stays. */
export const ALIAS_SCRIPTS: Readonly<Record<string, string>> = {
  'ci:typecheck': 'typecheck',
  'ci:lint': 'lint',
  'ci:format': 'format:check',
  'ci:arch:check': 'check:arch',
  'ci:arch:graph': 'depcruise',
  'ci:deadcode': 'deadcode',
};

/** One of those names where a script is declared or called: neither inside a longer name nor before a further segment. */
const FORMER_SCRIPT = new RegExp(`(?<![\\w:-])(?:${Object.keys(ALIAS_SCRIPTS).join('|')})(?![\\w:-])`);

const WORKFLOWS = '.github/workflows';

/** Each line of package.json, of a pipeline or of the git hooks that declares or calls a script that only ran another one. */
export const aliasScripts: Places = (project) =>
  ['package.json', '.gitlab-ci.yml', 'lefthook.yml', ...project.filesIn(WORKFLOWS)].flatMap((file) =>
    (project.textOf(file) ?? '')
      .split('\n')
      .flatMap((line, index) => (FORMER_SCRIPT.test(line) ? [`${file}:${index + 1}`] : [])),
  );
