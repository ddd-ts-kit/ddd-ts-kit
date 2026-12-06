import type { Workspace } from '../workspace';
import { planFiles, type PlanScope } from './plan-files/plan-files';
import { RULE_LINE } from './rule-line';

/**
 * The rules written for each row of the plan, by row id, as the plan-slices skill writes them
 * under the tables, read in every file of the plan. A row with several lines gets them joined
 * with `; `. Ids are text: `4.15` and `D4.01` are kept as written.
 */
export function readSliceRules(ws: Workspace, scope: PlanScope = {}): ReadonlyMap<string, string> {
  const rules = new Map<string, string>();
  const lines = planFiles(ws, scope).flatMap((file) => (ws.read(file) ?? '').split('\n'));

  for (const line of lines) {
    const [, id, text] = RULE_LINE.exec(line) ?? [];

    if (id !== undefined && text !== undefined) {
      const present = rules.get(id);

      rules.set(id, present === undefined ? text : `${present}; ${text}`);
    }
  }

  return rules;
}
