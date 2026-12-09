import { CliError } from '../cli-error';
import { readSlices } from '../progress/read-slices';
import { formatStoryPhases } from '../stories/format-story-phases';
import { readStoryPhases } from '../stories/read-story-phases';
import { readStoryPlace } from '../stories/read-story-place';
import { STORY_GATES } from '../stories/story-gate';
import { Workspace } from '../workspace';
import { defineCommand } from './command';
import { stdoutJson } from '../json/stdout-json';

/**
 * Where a story stands, phase by phase: specification, rows, design review, acceptance written and
 * locked, rows done, acceptance passing, report; and the next step. In the worktree of a story,
 * the story is the one it takes. `--gate build` exits 1 until the code of the story may start,
 * `--gate close` until it may go to its pull request. A phase this checkout cannot read (the trunk
 * merged in, outside the worktree of the story) is marked `[-]`, `not read` in `--json`, and holds
 * no gate. Reads, never writes.
 */
export const storyCommand = defineCommand({
  name: 'story',
  positionals: '[<story>]',
  options: { gate: { type: 'string', values: STORY_GATES } },
  run(args, io) {
    const root = args.projectRoot;
    const story = storyAsked(root, args.positionals[0]);
    const gate = args.text('gate');

    const phases = readStoryPhases(
      new Workspace(root, false),
      story,
      readSlices(new Workspace(root, false), { archived: true }) ?? [],
    );

    const headless = openedHeadless(root, story);

    const met = phases.filter((phase) => gate === 'close' || phase.gate === 'build').every((phase) => phase.met);

    io.out(
      args.json
        ? stdoutJson({
            story,
            gate: gate ?? null,
            met,
            headless,
            next: phases.find((phase) => !phase.met)?.next ?? null,
            unread: phases.filter((phase) => phase.state === 'not read').map((phase) => phase.id),
            phases,
          })
        : formatStoryPhases(story, phases, { gate, headless }),
    );

    return gate !== undefined && !met ? 1 : 0;
  },
});

/** The worktree is the one of the story, and its last `story-scope` was run with `--headless`. */
function openedHeadless(root: string, story: string): boolean {
  const place = readStoryPlace(root);

  return place?.headless === true && place.story.toLowerCase() === story.toLowerCase();
}

/** The story named, or the one of the worktree. */
function storyAsked(root: string, named: string | undefined): string {
  const story = named ?? readStoryPlace(root)?.story;

  if (story === undefined) {
    throw new CliError(
      'Which story? This is not the worktree of a story.',
      'Name it (`npx ddd-ts-kit story US5`), or run it from the worktree `npx ddd-ts-kit story-scope US5` opened.',
    );
  }

  return story;
}
