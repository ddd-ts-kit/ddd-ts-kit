import { cli, tempDir, write } from '../helpers';
import { jsonAt } from './json-at';

/** A project of the given files, one line of code where a content says nothing. */
export function projectOf(files: Readonly<Record<string, string>>): string {
  const root = tempDir('survey');

  for (const [file, content] of Object.entries(files)) {
    write(root, file, content);
  }

  return root;
}

/** Each finding of a survey as `file:line rule`, in the order the report gives them. */
export function leaksOf(root: string, ...args: string[]): string[] {
  const findings = jsonAt(cli(root, 'survey', '--json', ...args).json(), 'findings');

  return (Array.isArray(findings) ? findings : []).map(
    (finding) => `${jsonAt(finding, 'file')}:${jsonAt(finding, 'line')} ${jsonAt(finding, 'rule')}`,
  );
}

export function modulesOf(root: string, ...args: string[]): unknown {
  return jsonAt(cli(root, 'survey', '--json', ...args).json(), 'modules');
}

export const NOTHING = 'export const nothing = 1;\n';
