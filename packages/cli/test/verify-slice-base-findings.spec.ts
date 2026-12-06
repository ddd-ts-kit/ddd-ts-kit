import { describe, expect, it } from 'vitest';
import { cli, read, write } from './helpers';
import { commitFiles } from './support/commit-files';
import { committedProject } from './support/committed-project';
import { git } from './support/git';
import { jsonAt } from './support/json-at';

const SERVICE = 'src/contexts/billing/domain/services/pricing.service.ts';
const SPEC = 'src/contexts/billing/test/unit/pricing.service.spec.ts';

const FLAGGED =
  'export class PricingService {\n  price(discounted: boolean): number {\n    return discounted ? 1 : 2;\n  }\n}\n';

/** A trunk whose service already takes a flag, with scripts that pass, and a slice branched from it. */
function sliceOnAWarnedTrunk(): string {
  const root = committedProject('verify-slice-base', '--context', 'billing:core', '--package-manager', 'npm');
  const manifest: { scripts: Record<string, string> } = JSON.parse(read(root, 'package.json'));

  manifest.scripts['regenerate'] = 'node -e ""';
  manifest.scripts['test'] = 'node -e ""';

  commitFiles(root, {
    message: 'feat(billing): prices',
    files: {
      'package.json': `${JSON.stringify(manifest, null, 2)}\n`,
      [SERVICE]: FLAGGED,
      [SPEC]: "import { it } from 'vitest';\n\nit('prices', () => undefined);\n",
    },
  });

  git(root, 'switch', '--quiet', '--create', 'build/billing');

  return root;
}

describe('verify-slice, on what the trunk already reported', () => {
  it('lists apart a warning the trunk already had on a file the slice changes, and passes', () => {
    const root = sliceOnAWarnedTrunk();

    write(root, SERVICE, `// priced in cents\n${FLAGGED}`);

    const result = cli(root, 'verify-slice', 'billing', '--since', 'main');
    const verification = cli(root, 'verify-slice', 'billing', '--since', 'main', '--json').json();

    expect(result.code).toBe(0);

    expect(result.stdout).toContain(
      'check (changed since main): ok, 1 finding(s) the base already had, listed apart\n',
    );

    expect(result.stdout).toContain('    Already reported before this change, by the base (not counted):\n');
    expect(result.stdout).toContain(`    ${SERVICE}:3  warn   clean/no-flag-argument\n`);

    expect(jsonAt(verification, 'check')).toMatchObject({
      warningCount: 0,
      violations: [],
      before: [{ file: SERVICE }],
    });
  });

  it('fails on the error the slice brings, the warning of the trunk still apart', () => {
    const root = sliceOnAWarnedTrunk();

    write(root, SERVICE, `import { z } from 'zod';\n\nexport const schema = z;\n${FLAGGED}`);

    const result = cli(root, 'verify-slice', 'billing', '--since', 'main');

    expect(result.code).toBe(1);
    expect(result.stdout).toContain('check (changed since main): 1 error(s), 1 finding(s) the base already had');
    expect(result.stdout).toContain(`    ${SERVICE}:1  error  layer/domain-purity\n`);
    expect(result.stdout).toContain(`    ${SERVICE}:5  warn   clean/no-flag-argument\n`);
  });
});
