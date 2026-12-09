import type { StoryGate } from './story-gate';
import type { StoryPhase } from './story-phase';

/** How the phases are asked: the gate to answer for, and whether the worktree was opened by a session nobody attends. */
interface Asked {
  readonly gate: StoryGate | undefined;
  readonly headless: boolean;
}

/** The mark of a phase: ticked when met, a dash when it was not read here, empty when not met. */
const MARKS = { met: 'x', 'not met': ' ', 'not read': '-' } as const;

/**
 * The phases of a story as text: one line each, then the next step, the mark of a headless session
 * and, when asked, the gate. A phase not read here is marked `[-]`, never ticked, and is named
 * beside a gate it did not hold and under a story with nothing else left.
 */
export function formatStoryPhases(story: string, phases: readonly StoryPhase[], { gate, headless }: Asked): string {
  const next = phases.find((phase) => !phase.met);
  const asked = gate === undefined ? [] : phases.filter((phase) => gate === 'close' || phase.gate === 'build');
  const width = Math.max(...phases.map((phase) => phase.title.length));
  const unread = phases.filter((phase) => phase.state === 'not read').map((phase) => phase.title);
  const notRead = unread.length === 0 ? '' : `${unread.join(', ')} not read here`;

  return [
    story,
    ...phases.map((phase) => `  [${MARKS[phase.state]}] ${phase.title.padEnd(width)}  ${phase.detail}`),
    '',
    next === undefined ? nothingLeft(notRead) : `Next: ${next.next}`,
    ...(headless
      ? [
          'headless: the session ends once the acceptance is locked and the pull request of the specification is open; the build starts after a `story-scope` without --headless.',
        ]
      : []),
    ...(gate === undefined
      ? []
      : [
          `gate ${gate}: ${asked.every((phase) => phase.met) ? 'met' : 'not met'}${asked.some((phase) => phase.state === 'not read') ? ` (${notRead})` : ''}`,
        ]),
  ].join('\n');
}

/** The next step of a story with no phase left: its pull request, unless a phase was not read here. */
function nothingLeft(notRead: string): string {
  return notRead === ''
    ? 'Next: nothing, the story is ready for its pull request.'
    : `Next: nothing left that this checkout reads; ${notRead}: run \`npx ddd-ts-kit story\` in the worktree of the story before its pull request.`;
}
