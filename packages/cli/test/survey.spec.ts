import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cli, tempDir, walk } from './helpers';
import { jsonAt } from './support/json-at';
import { leaksOf, NOTHING, projectOf } from './support/survey-fixtures';

const LEAKING = {
  'src/modules/billing/domain/invoice.ts':
    "import { Entity } from 'typeorm';\n\nexport const issuedAt = () => new Date();\n",
  'src/modules/billing/application/pay.ts': "import { Order } from '../../ordering/domain/order';\n",
  'src/modules/ordering/domain/order.ts': 'export class Order {}\n',
};

describe('survey, as a command', () => {
  it('reads a project that has no config, writes nothing and exits 0 with findings', () => {
    const root = projectOf(LEAKING);
    const before = walk(root);
    const result = cli(root, 'survey');

    expect(result.code).toBe(0);
    expect(walk(root)).toEqual(before);

    expect(result.stdout).toBe(
      [
        '3 source files read.',
        '  2 modules: src/modules/billing (2), src/modules/ordering (1)',
        '  business code: 2 files of domain, 1 of application, 0 services outside any layer',
        '',
        'Imports of the model or the storage of another module: 1  (context/published-language-only)',
        '  src/modules/billing/application/pay.ts:1  billing imports the inside of ordering: src/modules/ordering/domain/order.ts',
        '',
        'Imports of the domain that lead outwards: 1  (layer/domain-purity)',
        '  src/modules/billing/domain/invoice.ts:1  the domain imports the package typeorm',
        '',
        'Business code that reads the clock: 1  (purity/no-system-clock)',
        '  src/modules/billing/domain/invoice.ts:3  reads the system clock: new Date() without argument',
        '',
        '3 findings. Why a rule exists, with an example: ddd-ts-kit explain <rule>.',
      ].join('\n'),
    );
  });

  it('gives the report as data, on one line, for the directory it is given', () => {
    const result = cli(projectOf(LEAKING), 'survey', 'src/modules', '--modules', '.', '--json');

    expect(result.stdout.split('\n')).toHaveLength(1);
    expect(cli(projectOf(LEAKING), 'survey', 'src').stdout).toContain('3 source files read in src.');
    expect(jsonAt(result.json(), 'directory')).toBe('src/modules');
    expect(jsonAt(result.json(), 'files')).toBe(3);

    expect(jsonAt(result.json(), 'modules')).toEqual([
      { directory: 'billing', files: 2 },
      { directory: 'ordering', files: 1 },
    ]);

    expect(jsonAt(result.json(), 'recognised')).toEqual({ domain: 2, application: 1, services: 0 });
    expect(jsonAt(result.json(), 'notJudged')).toEqual([]);
  });

  it('prints five findings of a rule and counts the others, every one under --all', () => {
    const clocks = Array.from({ length: 7 }, (_, at) => `export const at${at} = () => Date.now();\n`).join('');
    const root = projectOf({ 'src/billing.service.ts': clocks });

    expect(cli(root, 'survey').stdout.match(/billing\.service\.ts:/g)).toHaveLength(5);
    expect(cli(root, 'survey').stdout).toContain('  and 2 more (--all)');
    expect(cli(root, 'survey', '--all').stdout.match(/billing\.service\.ts:/g)).toHaveLength(7);
  });

  it('names eight modules and counts the others', () => {
    const names = Array.from({ length: 10 }, (_, at) => [`src/modules/m${at}/domain/a.ts`, NOTHING]);

    expect(cli(projectOf(Object.fromEntries(names)), 'survey').stdout).toContain('src/modules/m7 (1) and 2 more');
  });

  it('says what it could not judge, so that no finding is not read as no leak', () => {
    const result = cli(projectOf({ 'src/main.ts': NOTHING }), 'survey').stdout;

    expect(result).toContain('1 source file read');
    expect(result).toContain('Not judged:\n  the boundaries between modules');
    expect(result).toContain('  the direction of the layers: no domain/ folder was recognised');
    expect(result).toContain('  the purity of the business code');
    expect(result).toContain('No leak found in what could be judged, which says nothing of the rest.');
  });

  it('says so when it judged everything and found nothing', () => {
    const root = projectOf({ 'modules/a/domain/a.ts': NOTHING, 'modules/b/domain/b.ts': NOTHING });

    expect(cli(root, 'survey').stdout).toContain('No leak found by these rules.');
  });

  it.each([
    [['survey'], 'holds no TypeScript source'],
    [['survey', 'nowhere'], 'nowhere is not a directory.'],
    [['survey', '--modules', 'nowhere'], '--modules nowhere is not a directory.'],
    [['survey', '--modules', '../elsewhere'], 'is outside the directory surveyed'],
  ])('refuses what it cannot read, exit 2: %j', (argv, message) => {
    const result = cli(tempDir('survey-refused'), ...argv);

    expect(result.code).toBe(2);
    expect(result.stderr).toContain(message);
  });

  it('is named by the refusal of a command that needs a config', () => {
    expect(cli(tempDir('survey-no-config'), 'check').stderr).toContain('`ddd-ts-kit survey` reads a project');
  });
});

describe('survey, the files it reads', () => {
  it('leaves out the specs, their helpers, the declarations and what a tool wrote', () => {
    const clock = 'export const now = () => Date.now();\n';

    const root = projectOf({
      'src/a.service.ts': clock,
      'src/a.service.spec.ts': clock,
      'src/types.d.ts': clock,
      'test/b.service.ts': clock,
      'dist/c.service.ts': clock,
      '.cache/d.service.ts': clock,
      'src/readme.md': 'text',
    });

    expect(leaksOf(root)).toEqual(['src/a.service.ts:1 purity/no-system-clock']);
  });

  it('reads what git sees, and neither an ignored file nor what a link leads to outside', () => {
    const clock = 'export const now = () => Date.now();\n';
    const outside = projectOf({ 'secret.service.ts': clock });
    const root = projectOf({ '.gitignore': 'ignored/\n', 'ignored/a.service.ts': clock, 'src/b.service.ts': clock });

    fs.symlinkSync(path.join(outside, 'secret.service.ts'), path.join(root, 'src/linked.service.ts'));
    spawnSync('git', ['init', '-q'], { cwd: root });

    expect(leaksOf(root)).toEqual(['src/b.service.ts:1 purity/no-system-clock']);

    fs.mkdirSync(path.join(root, 'moved'));
    fs.writeFileSync(path.join(root, 'moved/secret.service.ts'), clock);
    spawnSync('git', ['add', '-A'], { cwd: root });
    fs.rmSync(path.join(root, 'moved'), { recursive: true });
    fs.symlinkSync(outside, path.join(root, 'moved'));

    expect(leaksOf(root)).toEqual(['src/b.service.ts:1 purity/no-system-clock']);
  });
});
