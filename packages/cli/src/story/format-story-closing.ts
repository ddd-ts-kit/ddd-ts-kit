import type { Remaining } from '../progress/remaining';
import { gistOf } from '../workspace/gist-of';
import type { StoryArchive } from './archive-story';
import { holdsToChange } from './holds-to-change';
import { ownersOf } from './owners-of';
import { type MarkerGroup, markerGroups } from './marker-groups';
import type { StoryClosing, StoryMarker } from './story-closing';

const MARK: Readonly<Record<Remaining['kind'], string>> = {
  review: 'TODO(review)',
  domain: 'TODO(domain)',
  platform: 'TODO(platform)',
  test: 'it.todo',
};

/**
 * `story-check` for a reader: a first line that says whether the story can close; then the rows
 * and the markers of its own that keep it open, by kind with the fix, then by why they are its own,
 * said once for those that share it; then the names of its design the code lacks; then its commits
 * without a change reference, blocking under the regulated profile or `--strict`; then the markers
 * that may be its own, listed without blocking. With `brief`, a marker is its `file:line` and the
 * first words of its text, as `todo --brief` cuts them, and a row not done its id, context and status.
 */
export function formatStoryClosing(closing: StoryClosing, brief = false): string {
  return [
    verdictLine(closing),
    ...openLines(closing, brief),
    ...ownLines(closing, brief),
    ...designLines(closing),
    ...unreferencedLines(closing),
    ...notBlocking(closing, brief),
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

function openLines({ open }: StoryClosing, brief: boolean): string[] {
  if (open.length === 0) {
    return [];
  }

  return [
    '',
    'Rows not done (the conductor marks a row done when its branch merges)',
    ...open.map((row) => `  #${row.id} ${row.context}${brief ? '' : ` "${row.slice}"`}: ${row.status}`),
  ];
}

function ownLines({ markers }: StoryClosing, brief: boolean): string[] {
  const groups = markerGroups(markers);

  return groups.flatMap((group, index) => {
    const ofKind = groups.filter(({ kind }) => kind === group.kind);
    const count = ofKind.reduce((sum, { markers: held }) => sum + held.length, 0);
    const opensKind = groups[index - 1]?.kind !== group.kind;

    return [
      ...(opensKind ? ['', `${MARK[group.kind]} (${count}): ${group.fix}`] : []),
      `  ${group.why}:`,
      ...group.markers.map((marker) => markerLine(marker, '', brief)),
    ];
  });
}

function markerLine(marker: StoryMarker, mark: string, brief: boolean): string {
  return `    ${marker.file}:${marker.line}  ${mark}${brief ? gistOf(marker.text) : marker.text}`;
}

function notBlocking(closing: StoryClosing, brief: boolean): string[] {
  const { unattributed, others } = closing;

  const listed =
    unattributed.length === 0
      ? []
      : [
          '',
          `Not blocking, unattributed (${unattributed.length}): settle each, or name its row in the marker (\`TODO(review): #<row> <remark>\`)`,
          ...unattributedLines(markerGroups(unattributed), brief),
        ];

  const counted =
    others.length === 0
      ? []
      : [
          '',
          `Not blocking: ${plural(others.length, 'marker')} of these contexts ${others.length === 1 ? 'belongs' : 'belong'} to rows of ${ownersOf(closing).join(', ')}.`,
        ];

  return [...listed, ...counted];
}

/** The markers that may belong to another open story, under the stories they may belong to, said once. */
function unattributedLines(groups: readonly MarkerGroup[], brief: boolean): string[] {
  const owners = [...new Set(groups.map(({ sharedWith }) => sharedWith.join(', ')))];

  return owners.flatMap((stories) => [
    `  may belong to open ${stories}:`,
    ...groups
      .filter(({ sharedWith }) => sharedWith.join(', ') === stories)
      .flatMap((group) => group.markers.map((marker) => markerLine(marker, `${MARK[group.kind]}  `, brief))),
  ]);
}

function notes({ story, canClose, strict, unread, archive, gate }: StoryClosing): string[] {
  if (canClose) {
    const lines = [
      ...(archive === undefined ? [] : [archiveLine(archive)]),
      ...(gate === undefined
        ? []
        : [
            `Next: \`${gate}\`, the gate of its pull request, reads the other phases of its close (acceptance passing, trunk merged in, origin, decisions, report).`,
          ]),
    ];

    return lines.length === 0 ? [] : ['', ...lines];
  }

  return [
    '',
    ...(strict ? ['--strict: every marker of its contexts keeps it open, whoever it belongs to.'] : []),
    ...(unread.length === 0
      ? []
      : [
          `Not a context of the project: ${unread.join(', ')}; a marker outside the contexts is its own only when attributed to one of its rows.`,
        ]),
    `Once each is settled: npx ddd-ts-kit story-check ${story}${gate === undefined ? '' : `, then ${gate}`}`,
  ];
}

/** What the archive of the plan of a story moved, and what is left to the caller. */
function archiveLine({ from, to, how }: StoryArchive): string {
  const what = how === 'file' ? `${from.join(', ')} to ${to} (git mv)` : `its rows from ${from.join(', ')} to ${to}`;

  return `Archived: moved ${what}, in the working tree; commit the move with the close of the story.`;
}
