import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO_ROOT } from './helpers';

const TEMPLATES = path.join(REPO_ROOT, 'packages/cli/templates');

/** The lines a wiring template writes into the imports region of a module file, with the template they come from. */
function importLines(): string[] {
  const templates = fs
    .readdirSync(TEMPLATES, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.tpl'))
    .map((file) => ({ file, text: fs.readFileSync(path.join(TEMPLATES, file), 'utf8') }))
    .filter(({ text }) => text.startsWith('@@imports\n'));

  return templates.flatMap(({ file, text }) =>
    (text.slice('@@imports\n'.length).split(/^@@/m)[0] ?? '')
      .split('\n')
      .filter((line) => line.trim() !== '' && !/^\{\{[#/][^}]*\}\}$/.test(line))
      .map((line) => `${file}: ${line}`),
  );
}

describe('the imports of a wiring template', () => {
  // The region merges what it is given line by line: a statement over several lines would be read as so many lines.
  it('hold one statement per line, which the region lays out for the width once the names are known', () => {
    const lines = importLines();

    expect(lines.length).toBeGreaterThan(50);
    // A line that is one variable holds statements the generator wrote, one per line.
    expect(lines.filter((line) => !/: (?:import [^;]*;|\{\{[\w.]+\}\})$/.test(line))).toEqual([]);
  });
});
