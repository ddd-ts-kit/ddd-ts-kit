import type { Remaining } from '../progress/remaining';
import { storyOf } from './story-of';
import type { StoryArchive } from './archive-story';
import type { StoryClosing, StoryMarker } from './story-closing';

const MARK: Readonly<Record<Remaining['kind'], string>> = {
  review: 'TODO(review)',
  domain: 'TODO(domain)',
  platform: 'TODO(platform)',
  test: 'it.todo',
};

const ORDER: readonly Remaining['kind'][] = ['review', 'domain', 'platform', 'test'];

/**
 * `story-check` for a reader: a first line that says whether the story can close; then the rows
 * and the markers of its own that keep it open, each with why it is its own and the fix; then the
 * names of its design the code lacks; then its commits without a change reference, blocking under
 * the regulated profile or `--strict`; then the markers that may be its own, listed without blocking.
 */
export function formatStoryClosing(closing: StoryClosing): string {
  return [
    verdictLine(closing),
    ...openLines(closing),
    ...ownLines(closing),
    ...designLines(closing),
    ...unreferencedLines(closing),
    ...notBlocking(closing),
    ...notes(closing),
  ].join('\n');
}

function verdictLine(closing: StoryClosing): string {
  const { story, rows, open, markers, design, contexts, canClose } = closing;

  if (canClose) {
    return `${story} can close: its ${plural(rows.length, 'row')} done, no marker of its own left${contexts.length === 0 ? '' : ` in ${contexts.join(', ')}`}.`;
  }

  const left = open.length === 0 ? 'every row done' : `${plural(open.length, 'row')} not done`;
  const departed = design.length === 0 ? '' : `, ${plural(design.length, 'name')} of its design not in the code`;

  const unreferenced = holdsToChange(closing)
    ? `, ${plural(closing.unreferenced.length, 'commit')} without a change reference`
    : '';

  return `${story} cannot close: ${left}, ${plural(markers.length, 'marker')} of its own left${departed}${unreferenced}.`;
}

/** True when the commits without a change reference keep the story open: the regulated profile, or `--strict`. */
function holdsToChange({ unreferenced, regulated, strict }: StoryClosing): boolean {
  return unreferenced.length > 0 && (regulated || strict);
}

/** The commits of the story that change a migration or a container without a `Change:` trailer. */
function unreferencedLines(closing: StoryClosing): string[] {
  const { unreferenced, regulated } = closing;
  const [first] = unreferenced;

  if (first === undefined) {
    return [];
  }

  const heading = holdsToChange(closing)
    ? `Without a change reference (${unreferenced.length}, ${regulated ? 'agents.profile regulated' : '--strict'}): ${first.fix}`
    : `Not blocking, without a change reference (${unreferenced.length}; blocks under agents.profile regulated, or with --strict): ${first.fix}`;

  return [
    '',
    heading,
    ...unreferenced.map(
      (commit) =>
        `  ${commit.sha}  ${commit.subject}  (${commit.rows.length === 0 ? 'names the story' : `Slice: ${commit.rows.join(', ')}`}; ${commit.files.join(', ')})`,
    ),
  ];
}

/** The names the design review of the done rows cites that the code lacks: the row departed from its design, unsaid. */
function designLines({ story, design }: StoryClosing): string[] {
  const [first] = design;

  if (first === undefined) {
    return [];
  }

  return [
    '',
    `Departed from its design (${design.length}): update the section of the row in ${first.document} to what it built, or list the name under \`### Compromises\` of \`## Report\` in docs/architecture/stories/${story}.md with why`,
    ...design.map((name) => `  ${name.document}:${name.line}  \`${name.cited}\`  (#${name.row}, ${name.why})`),
  ];
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function openLines({ open }: StoryClosing): string[] {
  if (open.length === 0) {
    return [];
  }

  return [
    '',
    'Rows not done (the conductor marks a row done when its branch merges)',
    ...open.map((row) => `  #${row.id} ${row.context} "${row.slice}": ${row.status}`),
  ];
}

function ownLines({ markers }: StoryClosing): string[] {
  return ORDER.flatMap((kind) => {
    const ofKind = markers.filter((marker) => marker.kind === kind);
    const [first] = ofKind;

    return first === undefined
      ? []
      : ['', `${MARK[kind]} (${ofKind.length}): ${first.fix}`, ...ofKind.map((marker) => markerLine(marker, ''))];
  });
}

function markerLine(marker: StoryMarker, mark: string): string {
  return `  ${marker.file}:${marker.line}  ${mark}${marker.text}  (${marker.why})`;
}

function notBlocking({ unattributed, others }: StoryClosing): string[] {
  const listed =
    unattributed.length === 0
      ? []
      : [
          '',
          `Not blocking, unattributed (${unattributed.length}): settle each, or name its row in the marker (\`TODO(review): #<row> <remark>\`)`,
          ...unattributed.map((marker) => markerLine(marker, `${MARK[marker.kind]}  `)),
        ];

  const owners = [
    ...new Set(others.flatMap((marker) => marker.attribution.rows.map((id) => storyOf(id) ?? id))),
  ].sort();

  const counted =
    others.length === 0
      ? []
      : [
          '',
          `Not blocking: ${plural(others.length, 'marker')} of these contexts ${others.length === 1 ? 'belongs' : 'belong'} to rows of ${owners.join(', ')}.`,
        ];

  return [...listed, ...counted];
}

function notes({ story, canClose, strict, unread, archive }: StoryClosing): string[] {
  if (canClose) {
    return archive === undefined ? [] : ['', archiveLine(archive)];
  }

  return [
    '',
    ...(strict ? ['--strict: every marker of its contexts keeps it open, whoever it belongs to.'] : []),
    ...(unread.length === 0
      ? []
      : [
          `Not a context of the project: ${unread.join(', ')}; a marker outside the contexts is its own only when attributed to one of its rows.`,
        ]),
    `Once each is settled: npx ddd-ts-kit story-check ${story}`,
  ];
}

/** What the archive of the plan of a story moved, or would move, and what is left to the caller. */
function archiveLine({ from, to, how, moved }: StoryArchive): string {
  const what = how === 'file' ? `${from.join(', ')} to ${to} (git mv)` : `its rows from ${from.join(', ')} to ${to}`;

  return moved
    ? `Archived: moved ${what}, in the working tree; commit the move with the close of the story.`
    : `Would archive: move ${what} (--dry-run moved nothing).`;
}
