import { markdownUnder } from '../check/project/markdown-under';
import { isPlanFile } from '../progress/plan-files/is-plan-file';
import { planFiles } from '../progress/plan-files/plan-files';
import type { Slice } from '../progress/slice';
import { Workspace } from '../workspace';
import type { DocumentPart } from './document-part';
import { partsOfDocument } from './parts-of-document';
import { partsOfSlices } from './parts-of-slices';

/** Where the plan, the design notes and the reviews of a project live. */
const ARCHITECTURE_DOCS = 'docs/architecture';
/** `X.fr.md` next to `X.md`: a translation says what its original says. */
const TRANSLATION = /^(.*)\.[a-z]{2}(?:-[A-Za-z]{2})?\.md$/;

/**
 * Every part of the design of the project, each with the rows of the slices tables it belongs
 * to: the cells and rule lines of each row in the files of the plan, the archive with them, then
 * the parts of the other Markdown files of docs/architecture. Left out: the files of the plan read
 * as documents, the documents written before the bootstrap, and a translation whose original is there.
 */
export function rowDocuments(root: string, slices: readonly Slice[]): DocumentPart[] {
  const ws = new Workspace(root, false);
  const textOf = (file: string): string => ws.read(file) ?? '';
  const ids = [...new Set(slices.map((row) => row.id))];
  const plans = planFiles(ws, { archived: true }).map((file) => partsOfSlices(file, textOf(file), ids));

  const links = new Map<string, string[]>();

  for (const [document, rows] of plans.flatMap((plan) => [...plan.links])) {
    links.set(document, [...(links.get(document) ?? []), ...rows]);
  }

  return [
    ...plans.flatMap(({ parts }) => parts),
    ...designDocuments(root).flatMap((document) =>
      partsOfDocument({ path: document, text: textOf(document) }, ids, links.get(document) ?? []),
    ),
  ];
}

function designDocuments(root: string): string[] {
  const documents = markdownUnder(root, ARCHITECTURE_DOCS);
  const known = new Set(documents);

  return documents.filter((document) => {
    const original = TRANSLATION.exec(document)?.[1];
    const translation = original !== undefined && known.has(`${original}.md`);

    return !isPlanFile(document) && !document.startsWith(`${ARCHITECTURE_DOCS}/before-bootstrap/`) && !translation;
  });
}
