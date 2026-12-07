import { describe, expect, it } from 'vitest';
import { reportMeasuresOf } from '../src/measures/report-measures-of';
import { readStoryPhases } from '../src/stories/read-story-phases';
import { Workspace } from '../src/workspace';
import { tempDir, write } from './helpers';

/** A story whose report pastes the given verification. */
function storyVerifiedBy(verification: string): string {
  return `# US5\n\n## Report\n\nThe customer places an order.\n\n### Verification\n\n${verification}\n`;
}

/** The report phase of US5 as `[met, detail]`. */
function reportPhaseOf(story: string): readonly [boolean, string] {
  const root = tempDir('report-verification');

  write(root, 'docs/architecture/stories/US5.md', story);

  const phase = readStoryPhases(new Workspace(root, false), 'US5', []).find(({ id }) => id === 'report');

  return [phase?.met ?? false, phase?.detail ?? ''];
}

describe('the verification of a story report', () => {
  it('takes the whole gate pasted for a verification', () => {
    const story = storyVerifiedBy('- `npm run verify`: exits 0');

    expect(reportPhaseOf(story)).toEqual([true, 'written, with its verification']);
    expect(reportMeasuresOf(story).verification).toBe(true);
  });

  it('takes the whole gate named before a colon, as a report writes its result', () => {
    const story = storyVerifiedBy('- npm run verify: ok');

    expect(reportPhaseOf(story)).toEqual([true, 'written, with its verification']);
    expect(reportMeasuresOf(story).verification).toBe(true);
  });

  it('does not take the check of a review loop for the whole gate: it leaves out the end-to-end specs and the contexts the branch does not reach', () => {
    const story = storyVerifiedBy('- `npm run verify:affected`: exits 0');

    expect(reportPhaseOf(story)).toEqual([
      false,
      'written, without `### Verification` naming `npm run verify` and its result',
    ]);

    expect(reportMeasuresOf(story).verification).toBe(false);
  });
});
