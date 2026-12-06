import type { DraftSection } from './draft-file';
import type { DraftFinding } from './drafts-report';

/** A bullet of the list at the margin: `- `, `* `, `+ ` or `1. `. */
const BULLET = /^[-*+]\s+(.+)$|^\d+[.)]\s+(.+)$/;

/** A bullet that says the list is empty, in English or in French: `None yet`, `Aucun pour l'instant`. */
const NONE =
  /^(?:none|nothing|no hot spot|aucun|aucune|rien|pas de point chaud)(?:\s+(?:yet|so far|for now|pour l['\u2019]instant|pour le moment|à ce stade))?\s*[.!]?$/iu;

/**
 * Each hot spot under `## Hot spots` is a warning with its count: a question still open, which
 * the owner decides blocks the next step or not.
 */
export function checkHotSpots(section: DraftSection, file: string): DraftFinding[] {
  const spots = section.lines.flatMap(({ line, text }) => {
    const match = BULLET.exec(text);
    const spot = (match?.[1] ?? match?.[2] ?? '').trim();

    return spot === '' || NONE.test(spot) ? [] : [{ line, spot }];
  });

  return spots.map(({ line, spot }, index) => ({
    severity: 'warning',
    check: 'hot-spot',
    file,
    line,
    message: `Hot spot ${index + 1} of ${spots.length}, still open: ${spot}`,
    fix: 'The owner decides whether it blocks the next step: answer it in the drafts, or keep it open on purpose.',
  }));
}
