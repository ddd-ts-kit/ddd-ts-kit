import { describe, expect, it } from 'vitest';
import { formatAcceptance } from '../src/acceptance/format-acceptance';
import type { StoryAcceptance } from '../src/acceptance/story-acceptance';

const NO_FILE = {
  kind: 'no-file',
  at: 'test/acceptance/us1.acceptance.spec.ts',
  message:
    'US1 has no acceptance spec: `npx ddd-ts-kit generate acceptance US1`, then one scenario per acceptance criterion.',
  from: 'written',
} as const;

const US1: StoryAcceptance = {
  story: 'US1',
  rows: [{ id: 'US1.01', kind: 'slice', slice: 'Place order', status: 'todo', scenarios: [] }],
  criteria: [],
  scenarios: [],
  amendments: [],
  problems: [NO_FILE],
};

const NEXT =
  '  Next: `npx ddd-ts-kit generate acceptance US1`, then one scenario per acceptance criterion; `npx ddd-ts-kit acceptance US1 --gate written` lists what is left before its code.';

describe('the acceptance of a story without spec', () => {
  it('says what to run, where no gate lists the missing spec', () => {
    expect(formatAcceptance([US1], undefined).split('\n')).toEqual([
      'US1  (no acceptance spec)',
      '  #US1.01 slice "Place order" (todo): no scenario',
      NEXT,
    ]);
  });

  it('leaves it to the problem a gate lists, which names the same command', () => {
    const gated = formatAcceptance([US1], 'written');

    expect(gated).toContain(`  ${NO_FILE.at}  ${NO_FILE.message}\n  gate written: 1 left`);
    expect(gated).not.toContain('Next:');
  });

  it('says nothing more of a story that has its spec', () => {
    const written = { ...US1, file: NO_FILE.at, problems: [] };

    expect(formatAcceptance([written], undefined)).not.toContain('Next:');
  });
});
