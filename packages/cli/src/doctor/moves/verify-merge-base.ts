import type { Places } from './places';

const FORMER_OPTION = /verify-merge(?![\w-])[^\n]*?(?<![\w-])--base(?![\w-])/;

const WORKFLOWS = '.github/workflows';

/** Each line of a script of package.json, of a pipeline or of the git hooks that hands `--base` to `verify-merge`. */
export const verifyMergeBase: Places = (project) =>
  ['package.json', '.gitlab-ci.yml', 'lefthook.yml', ...project.filesIn(WORKFLOWS)].flatMap((file) =>
    (project.textOf(file) ?? '')
      .split('\n')
      .flatMap((line, index) => (FORMER_OPTION.test(line) ? [`${file}:${index + 1}`] : [])),
  );
