/** The drafts of steps 1 to 4 the specs of drafts-check start from, as the skills write them, and how they read its report. */
import { cli, tempDir, write } from '../helpers';
import { jsonAt } from './json-at';

export const DIR = 'docs/architecture';

export const DISCOVERY = `# Domain discovery

## Timeline
| # | Actor | Command | Domain event | Then (policy) | Needs to see (read model) |
|---|---|---|---|---|---|
| 1 | Customer | Place order | Order placed | whenever Order placed, Reserve stock | Catalogue |
| 2 | Warehouse | Reserve stock | Stock reserved | | |
| 3 | Accountant | Issue invoice | Invoice issued | | |
| 4 | Customer | (reads) | | | My orders |

## Rules and examples
| Rule | Accepted | Refused |
|---|---|---|
| An order cannot be paid twice | order 12, unpaid, paid 40.00 on 3 May | order 12, paid on 3 May, paid again on 4 May |

## Hot spots
`;

export const CONTEXTS = `# Bounded contexts

| Context | Classification | Purpose (two sentences, business terms) | Owns (events of the timeline) | Owner |
|---|---|---|---|---|
| ordering | core | Takes the orders of the shops. | 1, 4 | sales |
| warehouse | supporting | Holds the stock. | 2 | logistics |
| billing | supporting | Bills the shops. | 3 | accounting |
`;

export const GLOSSARY = `# Ubiquitous language (before the bootstrap)

## ordering
| Term | Meaning | Not to be confused with |
|---|---|---|
| Order | A shop's request to buy products | billing: Invoice |
| Place | To submit an order | |

## warehouse
| Term | Meaning | Not to be confused with |
|---|---|---|
| Stock | What the warehouse holds | |

## billing
| Term | Meaning | Not to be confused with |
|---|---|---|
| Invoice | The debt an order creates | |
`;

export const MAP = `# Context map (draft)
| Downstream | Upstream | Pattern | What crosses | Why this pattern |
|---|---|---|---|---|
| warehouse | ordering | published-language | event \`ordering.order.placed\` | the warehouse reacts |
| billing | ordering | published-language | event \`ordering.order.placed\` | billing reacts |
`;

export type Drafts = Partial<Record<'discovery' | 'contexts' | 'glossary' | 'context-map', string>>;

/** A repository without project holding the drafts given, under docs/architecture/. */
export function repository(drafts: Drafts): string {
  const root = tempDir('drafts-check');

  for (const [name, text] of Object.entries(drafts)) {
    write(root, `${DIR}/${name}.md`, text);
  }

  return root;
}

export const ALL: Drafts = { discovery: DISCOVERY, contexts: CONTEXTS, glossary: GLOSSARY, 'context-map': MAP };

/** The findings of `--json`, each as `file:line severity check`. */
export function findingsOf(root: string, ...args: string[]): string[] {
  const findings = jsonAt(cli(root, 'drafts-check', '--json', ...args).json(), 'findings');

  return (Array.isArray(findings) ? findings : []).map(
    (finding) =>
      `${String(jsonAt(finding, 'file'))}:${String(jsonAt(finding, 'line'))} ${String(jsonAt(finding, 'severity'))} ${String(jsonAt(finding, 'check'))}`,
  );
}
