import { relinked } from './relinked';
import type { TakenRows } from './taken-rows';

/**
 * The text of the plan of one story: a title, its table under the header it had, then its rule
 * lines, the links they carry written again from where they were (`from`) to where they go (`to`).
 */
export function storyPlanText(
  code: string,
  taken: readonly TakenRows[],
  places: { from: readonly string[]; to: string },
): string {
  const [
    header = '| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |',
    separator = '|---|---|---|---|---|---|---|---|',
  ] = taken.find((part) => part.header !== undefined)?.header ?? [];

  const moved = (lines: readonly string[], index: number): string[] =>
    lines.map((line) => relinked(line, { from: places.from[index] ?? places.to, to: places.to }));

  const rows = taken.flatMap((part, index) => moved(part.rows, index));
  const rules = taken.flatMap((part, index) => moved(part.rules, index));

  return [
    `# ${code}`,
    '',
    header,
    separator,
    ...rows,
    ...(rules.length === 0 ? [] : ['', '## Rules', '', ...rules]),
    '',
  ].join('\n');
}
