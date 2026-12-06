import { CliError } from '../cli-error';
import { runGit } from '../commit/run-git';
import { readConfig } from '../config';
import { readRemaining } from '../progress/read-remaining';
import { readSlices } from '../progress/read-slices';
import { THE_PLAN } from '../progress/plan-files/plan-places';
import type { Slice } from '../progress/slice';
import { Workspace } from '../workspace';
import { attributeMarkers } from './attribute-markers';
import { closingOf } from './closing-of';
import { designDepartures } from './design-departures';
import { mayKeepOpen } from './may-keep-open';
import { projectContexts } from './project-contexts';
import type { StoryClosing } from './story-closing';
import { storyOf } from './story-of';
import { storyScope } from './story-scope';
import { unreferencedCommits } from './unreferenced-commits';

/**
 * Whether the story or milestone `asked` (`M1`, `#M1`) can close, read from the plan and its archive, the
 * markers of the tree and, for the markers that may be its own, the commits that wrote them; from
 * the design review of its done rows against the tree, each name cited there that the code lacks
 * being a blocker unless the report lists it as a compromise; and from the commits of the story on
 * the current branch, each one changing a migration or a container file without a `Change:`
 * trailer being a blocker under the regulated profile or with `strict`, and listed otherwise.
 */
export function readStoryClosing(root: string, asked: string, strict: boolean): StoryClosing {
  const ws = new Workspace(root, false);
  const { config } = readConfig(root);
  const rows = readSlices(ws, { archived: true });

  if (rows === undefined) {
    throw new CliError(
      `No file of the plan, ${THE_PLAN}, has a slices table.`,
      'Plan the slices first (the skill ddd-ts-kit:plan-slices writes the table), then run story-check again.',
    );
  }

  const story = asked.replace(/^#/, '');

  if (!rows.some((row) => storyOf(row.id) === story)) {
    throw unknownStory(story, rows);
  }

  const contexts = projectContexts(ws, config);
  const scope = storyScope(story, rows, contexts);
  const candidates = readRemaining(ws, config).filter((marker) => mayKeepOpen(marker, scope));
  const ids = [...new Set(rows.map((row) => row.id))];
  const markers = attributeMarkers(root, candidates, { ids, git: runGit });
  const design = designDepartures({ root, config }, story, rows);
  const unreferenced = unreferencedCommits(root, { story, ids, git: runGit });
  const regulated = config.agents.profile === 'regulated';

  return closingOf(story, { rows, markers, contexts, design, unreferenced, regulated }, strict);
}

function unknownStory(story: string, rows: readonly Slice[]): CliError {
  const known = [...new Set(rows.map((row) => storyOf(row.id)))].filter((code) => code !== undefined);
  const row = rows.find((candidate) => candidate.id === story);
  const ofRow = row === undefined ? '' : `#${story} is a row: its story is ${storyOf(story) ?? 'none'}. `;

  const use =
    known.length > 0
      ? `Use one of: ${known.join(', ')}.`
      : 'Number the rows with the code of their story or milestone (`US5.03`, `M2.07`), as the skill ddd-ts-kit:plan-slices says.';

  return new CliError(
    `No row of the plan, its archive counted, belongs to the story or milestone "${story}".`,
    `${ofRow}Pass the code the ids of its rows start with (\`M1\` for \`M1.03\`). ${use}`,
  );
}
