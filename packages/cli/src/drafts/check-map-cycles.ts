import type { DraftFinding } from './drafts-report';
import type { MapRow } from './map-rows-of';

/**
 * The draft context map has no cycle, of two contexts each upstream of the other or longer,
 * `context/no-cycle` refusing it once the bootstrap declared the upstreams: one error per cycle,
 * at the row that closes it.
 */
export function checkMapCycles(rows: readonly MapRow[], file: string): DraftFinding[] {
  const state = new Map<string, 'open' | 'closed'>();
  const findings: DraftFinding[] = [];

  const visit = (context: string, chain: readonly string[]): void => {
    const path = [...chain, context];

    state.set(context, 'open');

    for (const row of rows.filter(({ downstream }) => downstream === context)) {
      if (state.get(row.upstream) === 'open') {
        findings.push(cycleAt(row, [...path.slice(path.indexOf(row.upstream)), row.upstream], file));
      } else if (!state.has(row.upstream)) {
        visit(row.upstream, path);
      }
    }

    state.set(context, 'closed');
  };

  for (const { downstream } of rows) {
    if (!state.has(downstream)) {
      visit(downstream, []);
    }
  }

  return findings;
}

function cycleAt(row: MapRow, cycle: readonly string[], file: string): DraftFinding {
  return {
    severity: 'error',
    check: 'cycle',
    file,
    line: row.line,
    message: `The context map closes a cycle, each downstream of the next: ${cycle.join(' -> ')}.`,
    fix: 'Keep one direction: one language and one model makes one context with modules; else turn one direction into an integration event, or find the concept both fight over (docs/guides/cycle-between-contexts.md). context/no-cycle refuses the cycle after the bootstrap.',
  };
}
