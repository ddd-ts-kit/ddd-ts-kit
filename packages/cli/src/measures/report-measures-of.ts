import { sectionOf } from '../stories/section-of';
import type { ReportMeasures } from './report-measures';
import { subsectionOf } from './subsection-of';

const DECISION = /^\s*[-*]\s+\**D\d+\b/;
const ITEM = /^\s*[-*]\s+\S/;
const INCIDENT = /incidents\/([\w.-]+\.md)/;
const INTENT = /intents\/[\w.-]+\.md/;
const TICKET = /\b[A-Z][A-Z0-9]+-\d+\b|(?<![\w.])#\d+\b|https?:\/\//;
/** The whole gate, never `verify:affected`, the check of a review loop. */
const WHOLE_GATE = /npm run verify(?![\w-]|:\w)/;

/** The decisions, the compromises, the verification and the origin a story file states. */
export function reportMeasuresOf(story: string): ReportMeasures {
  const report = sectionOf(story, 'Report') ?? '';
  const origin = sectionOf(story, 'Origin') ?? '';

  return {
    decisions: story.split('\n').filter((line) => DECISION.test(line)).length,
    compromises: (subsectionOf(report, 'Compromises') ?? '').split('\n').filter((line) => ITEM.test(line)).length,
    verification: WHOLE_GATE.test(subsectionOf(report, 'Verification') ?? ''),
    ...originOf(origin),
  };
}

function originOf(origin: string): Pick<ReportMeasures, 'origin' | 'incident'> {
  const incident = INCIDENT.exec(origin)?.[1];

  if (incident !== undefined) {
    return { origin: 'incident', incident: `docs/architecture/incidents/${incident}` };
  }

  if (INTENT.test(origin)) {
    return { origin: 'intent' };
  }

  return TICKET.test(origin) ? { origin: 'ticket' } : {};
}
