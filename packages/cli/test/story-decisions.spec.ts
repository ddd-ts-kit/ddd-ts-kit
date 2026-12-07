import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { readStoryPhases } from '../src/stories/read-story-phases';
import type { StoryPhase } from '../src/stories/story-phase';
import { Workspace } from '../src/workspace';
import { tempDir, write } from './helpers';

const SPECIFICATION = 'docs/architecture/stories/US5.md';
const GLOSSARY = 'src/contexts/ordering/CONTEXT.md';

/** The decisions phase of US5, in a project holding its story file with these decisions and the glossary of ordering. */
function decisionsPhase(decisions: string, report = ''): StoryPhase {
  const root = tempDir('story-decisions');

  write(root, GLOSSARY, '# ordering\n\n| Term | Meaning |\n|---|---|\n| Order number | a sequence per shop |\n');
  write(root, SPECIFICATION, `# US5 Place an order\n\n## Decisions\n\n${decisions}\n${report}`);

  const phase = readStoryPhases(new Workspace(root, false), 'US5', []).find(({ id }) => id === 'decisions');

  if (phase === undefined) {
    throw new Error('no decisions phase');
  }

  return phase;
}

describe('the fate of each decision taken without the owner, at the close of a story', () => {
  it('holds the close gate on a decision without a fate, and names it with the three fates and how to write them', () => {
    const phase = decisionsPhase(
      [
        '- D1 (provisional): the number is a sequence. Why: readable. Alternatives: a UUID. Where: `Order`.',
        `  Fate: accepted, in \`${GLOSSARY}\`.`,
        '- D2 (provisional): an empty order is refused. Why: nothing to pay. Alternatives: a draft.',
      ].join('\n'),
    );

    expect(phase).toMatchObject({ met: false, gate: 'close', title: 'decisions settled', detail: 'D2 has no fate' });

    expect(phase.next).toBe(
      'Give D2 its fate in docs/architecture/stories/US5.md, on a `Fate:` line under it: `Fate: accepted, in <where it now lives: a line of a CONTEXT.md, a rule, an ADR>` once the owner agreed and it is written there; `Fate: reversed by <the commit or the row that undoes it>`; or `Fate: open: <why it still waits>; owner: <who settles it>`, which the report lists as open.',
    );
  });

  it('takes each of the three fates, and says who settles a decision left open', () => {
    const phase = decisionsPhase(
      [
        `- D1 (provisional): the number is a sequence. Fate: accepted, now in \`${GLOSSARY}\`, the row Order number.`,
        '- **D2** (provisional): an empty order is a draft.',
        '  Fate: reversed by #US5.03, which refuses it.',
        '- D3 (provisional): a customer sees the orders of the shop.',
        '  Fate: open: the owner asks legal first; owner: Ann Ortiz (product).',
      ].join('\n'),
    );

    expect(phase).toMatchObject({
      met: true,
      detail: '3 decisions: D1 accepted, D2 reversed, D3 open (owner: Ann Ortiz (product))',
    });
  });

  it('says what each fate written short lacks', () => {
    const phase = decisionsPhase(
      [
        '- D1: a sequence. Fate: accepted.',
        '- D2: an ADR. Fate: accepted in `docs/adr/0009-order-numbers.md`.',
        '- D3: a draft. Fate: reversed.',
        '- D4: the shop. Fate: open: legal answers in May.',
        '- D5: the shop again. Fate: open; owner: Ann.',
        '- D6: the currency. Fate: open.',
        '- D7: the tax. Fate: dropped.',
        '- D8: the rounding. Fate: accepted, in <where it now lives>.',
      ].join('\n'),
    );

    expect(phase.met).toBe(false);

    expect(phase.detail).toBe(
      [
        'D1 accepted without where it now lives',
        'D2 accepted in docs/adr/0009-order-numbers.md, which does not exist',
        'D3 reversed without what reverses it',
        'D4 open without who settles it',
        'D5 open without why it still waits',
        'D6 open without why it still waits nor who settles it',
        'D7 has a fate other than accepted, reversed or open',
        'D8 has the fate of the template, not written',
      ].join('; '),
    );

    expect(phase.next).toMatch(/^Give D1, D2, D3, D4, D5, D6, D7, D8 their fate in /);
  });

  it('reads a decision written in the report too, its fate wherever the decision is listed', () => {
    const phase = decisionsPhase(
      '- D1 (provisional): the number is a sequence.\n',
      [
        '## Report',
        '',
        '- D1 (provisional): the number is a sequence. Fate: open: the owner reads it at the review; owner: Ann.',
        '- D2 (provisional): the order keeps its currency.',
        '',
        'D3 is mentioned in a sentence, not listed.',
        '',
      ].join('\n'),
    );

    expect(phase).toMatchObject({ met: false, detail: 'D2 has no fate' });
  });

  it('counts one decision in the singular, and none for a story that took none', () => {
    expect(decisionsPhase(`- D1: a sequence. Fate: accepted, in \`${GLOSSARY}\`.`).detail).toBe(
      '1 decision: D1 accepted',
    );

    expect(decisionsPhase('')).toMatchObject({ met: true, detail: 'no decision taken without the owner' });
  });

  it('does not take the decision of the template for one the story took', () => {
    const root = tempDir('story-decisions-template');

    const template = readFileSync(
      path.resolve(__dirname, '../../../plugin/skills/story/story-template.md'),
      'utf8',
    ).replaceAll('<code>', 'US5');

    write(root, SPECIFICATION, template);

    expect(readStoryPhases(new Workspace(root, false), 'US5', [])).toContainEqual(
      expect.objectContaining({ id: 'decisions', met: true, detail: 'no decision taken without the owner' }),
    );
  });
});

describe('a story opened before the close asked each decision its fate', () => {
  /** The decisions phase of US5 in the worktree of the story, its story.json as `place` writes it. */
  function inWorktree(place: Record<string, string>): StoryPhase | undefined {
    const root = tempDir('story-decisions-worktree');

    write(
      root,
      SPECIFICATION,
      '# US5 Place an order\n\n## Decisions\n\n- D1 (provisional): the number is a sequence.\n',
    );

    write(
      root,
      '.ddd-ts-kit/story.json',
      JSON.stringify({ story: 'US5', base: 'main', branch: 'story/us5', ...place }),
    );

    return readStoryPhases(new Workspace(root, false), 'US5', []).find(({ id }) => id === 'decisions');
  }

  it('names a decision without a fate and lets the story close, its story.json naming no version', () => {
    expect(inWorktree({})).toMatchObject({
      met: true,
      detail:
        'D1 has no fate: not required, the story was opened before ddd-ts-kit 0.124.0; give each its `Fate:` line all the same, or it stays in the report alone',
    });
  });

  it('holds the close of a story opened by a version that asks it', () => {
    expect(inWorktree({ openedWith: '0.124.0' })).toMatchObject({ met: false, detail: 'D1 has no fate' });
  });

  it('holds the close of another story than the one of the worktree', () => {
    expect(inWorktree({ story: 'US4' })).toMatchObject({ met: false, detail: 'D1 has no fate' });
  });
});
