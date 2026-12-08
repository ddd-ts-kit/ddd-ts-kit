import type { StoryGate } from './story-gate';
import type { StoryPhase } from './story-phase';

/** How the phases are asked: the gate to answer for, and whether the worktree was opened by a session nobody attends. */
interface Asked {
  readonly gate: StoryGate | undefined;
  readonly headless: boolean;
}

/** The phases of a story as text: one line each, then the next step, the mark of a headless session and, when asked, the gate. */
export function formatStoryPhases(story: string, phases: readonly StoryPhase[], { gate, headless }: Asked): string {
  const next = phases.find((phase) => !phase.met);
  const asked = gate === undefined ? [] : phases.filter((phase) => gate === 'close' || phase.gate === 'build');
  const width = Math.max(...phases.map((phase) => phase.title.length));

  return [
    story,
    ...phases.map((phase) => `  [${phase.met ? 'x' : ' '}] ${phase.title.padEnd(width)}  ${phase.detail}`),
    '',
    next === undefined ? 'Next: nothing, the story is ready for its pull request.' : `Next: ${next.next}`,
    ...(headless
      ? [
          'headless: the session ends once the acceptance is locked and the pull request of the specification is open; the build starts after a `story-scope` without --headless.',
        ]
      : []),
    ...(gate === undefined ? [] : [`gate ${gate}: ${asked.every((phase) => phase.met) ? 'met' : 'not met'}`]),
  ].join('\n');
}
