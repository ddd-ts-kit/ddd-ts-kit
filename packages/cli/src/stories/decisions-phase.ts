import type { Workspace } from '../workspace';
import type { PhaseReading } from './phase-reading';

/** An item of a list that opens on a decision taken without the owner, `- D3 (provisional): ...`; not the one of the template, whose what is `<what>`. */
const DECISION = /^\s*[-*]\s+\**(D\d+)\b(?![^:\n]*:\s*<[^<>\n]+>)/;
/** A line that ends an item: blank, a heading, or the next item of the list at its margin. */
const ITEM_END = /^(?:\s*$|#|[-*]\s)/;
const FATE = /\bFate:\s*(.*)$/i;
const PLACEHOLDER = /<[^<>\n]+>/;
const FATE_KIND = /^(accepted|reversed|open)\b[\s,:;.-]*(.*)$/i;
/** The last `owner:` of an open fate, the reason before it. */
const OWNER = /^(.*)\bowner:(.*)$/i;
/** A document of the project named in backticks: `src/contexts/ordering/CONTEXT.md`, `docs/adr/0009-numbers.md:12`. */
const DOCUMENT = /`([^`\s]+\/[^`\s]+\.md)(?::\d+)?`/g;

/** A decision of the story, and its fate as written: the text after `Fate:`. */
interface Decision {
  readonly id: string;
  readonly fate: string | undefined;
}

/** A decision of the story and its fate as read: settled, or what it lacks. */
interface Verdict {
  readonly id: string;
  readonly settled: boolean;
  readonly says: string;
}

/**
 * Each decision the story took without its owner, a list item `D<n>` of its file (under
 * `## Decisions`, restated in `## Report`), has its fate on a `Fate:` line: accepted, in the
 * living document that now holds it; reversed by the change or the row that undoes it; or open,
 * with why it still waits and who settles it. Read at the close: once the pull request merges,
 * nothing else brings a decision back from the archived report.
 */
export function decisionsPhase(
  ws: Workspace,
  story: string,
  { specification, required }: { specification: string | undefined; required: boolean },
): PhaseReading {
  const verdicts = decisionsIn(specification === undefined ? '' : (ws.read(specification) ?? '')).map((decision) =>
    verdictOf(ws, decision),
  );

  const unsettled = verdicts.filter(({ settled }) => !settled);

  return {
    id: 'decisions',
    title: 'decisions settled',
    met: unsettled.length === 0 || !required,
    detail: required || unsettled.length === 0 ? detailOf(verdicts, unsettled) : spared(unsettled),
    next: nextOf(story, unsettled),
    gate: 'close',
  };
}

/** Each decision of the file once, with its fate: the first item of it that carries one. */
function decisionsIn(text: string): Decision[] {
  const lines = text.split('\n');

  const items = lines.flatMap((line, at) => {
    const id = DECISION.exec(line)?.[1];

    return id === undefined ? [] : [{ id, text: [line, ...continuationOf(lines, at + 1)].join(' ') }];
  });

  return [...new Set(items.map(({ id }) => id))].map((id) => ({
    id,
    fate: items
      .filter((item) => item.id === id)
      .map(({ text }) => FATE.exec(text)?.[1])
      .find((fate) => fate !== undefined),
  }));
}

function continuationOf(lines: readonly string[], from: number): readonly string[] {
  const end = lines.findIndex((line, at) => at >= from && ITEM_END.test(line));

  return lines.slice(from, end === -1 ? undefined : end);
}

function verdictOf(ws: Workspace, { id, fate }: Decision): Verdict {
  if (fate === undefined) {
    return { id, settled: false, says: `${id} has no fate` };
  }

  if (PLACEHOLDER.test(fate)) {
    return { id, settled: false, says: `${id} has the fate of the template, not written` };
  }

  const [, kind = '', rest = ''] = FATE_KIND.exec(fate.trim()) ?? [];
  const told = trimmed(rest);

  switch (kind.toLowerCase()) {
    case 'accepted':
      return acceptedVerdict(ws, id, trimmed(told.replace(/^(?:now\s+)?(?:in|into|at)\s+/i, '')));
    case 'reversed':
      return trimmed(told.replace(/^by\b/i, '')) === ''
        ? { id, settled: false, says: `${id} reversed without what reverses it` }
        : { id, settled: true, says: `${id} reversed` };
    case 'open':
      return openVerdict(id, told);
    default:
      return { id, settled: false, says: `${id} has a fate other than accepted, reversed or open` };
  }
}

function acceptedVerdict(ws: Workspace, id: string, place: string): Verdict {
  if (place === '') {
    return { id, settled: false, says: `${id} accepted without where it now lives` };
  }

  const missing = [...place.matchAll(DOCUMENT)].map(([, file = '']) => file).filter((file) => !ws.exists(file));

  return missing.length === 0
    ? { id, settled: true, says: `${id} accepted` }
    : { id, settled: false, says: `${id} accepted in ${missing.join(', ')}, which does not exist` };
}

function openVerdict(id: string, told: string): Verdict {
  const [, before = told, after = ''] = OWNER.exec(told) ?? [];
  const reason = trimmed(before);
  const owner = trimmed(after);
  const lacks = [reason === '' ? 'why it still waits' : '', owner === '' ? 'who settles it' : ''].filter(Boolean);

  return lacks.length === 0
    ? { id, settled: true, says: `${id} open (owner: ${owner})` }
    : { id, settled: false, says: `${id} open without ${lacks.join(' nor ')}` };
}

/** The text without the punctuation that joins it to what is around it. */
function trimmed(text: string): string {
  return text.replace(/^[\s,:;.-]+|[\s,;.]+$/g, '');
}

/** What a story opened before the close asked a fate of each decision is told instead of refused. */
function spared(unsettled: readonly Verdict[]): string {
  return `${unsettled.map(({ says }) => says).join('; ')}: not required, the story was opened before ddd-ts-kit 0.124.0; give each its \`Fate:\` line all the same, or it stays in the report alone`;
}

function detailOf(verdicts: readonly Verdict[], unsettled: readonly Verdict[]): string {
  if (unsettled.length > 0) {
    return unsettled.map(({ says }) => says).join('; ');
  }

  return verdicts.length === 0
    ? 'no decision taken without the owner'
    : `${verdicts.length} decision${verdicts.length === 1 ? '' : 's'}: ${verdicts.map(({ says }) => says).join(', ')}`;
}

function nextOf(story: string, unsettled: readonly Verdict[]): string {
  const named = unsettled.length === 0 ? 'each decision D<n>' : unsettled.map(({ id }) => id).join(', ');

  return `Give ${named} ${unsettled.length > 1 ? 'their' : 'its'} fate in docs/architecture/stories/${story}.md, on a \`Fate:\` line under it: \`Fate: accepted, in <where it now lives: a line of a CONTEXT.md, a rule, an ADR>\` once the owner agreed and it is written there; \`Fate: reversed by <the commit or the row that undoes it>\`; or \`Fate: open: <why it still waits>; owner: <who settles it>\`, which the report lists as open.`;
}
