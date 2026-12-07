import fs from 'node:fs';
import path from 'node:path';
import { cli, tempDir, write } from '../helpers';
import { committedProject } from './committed-project';
import { git } from './git';

/** What `affected --run probe` printed and answered, and what the script `probe` was run with, when it ran. */
export interface ProbeRun {
  readonly code: number;
  readonly stdout: string;
  readonly run: unknown;
}

/** A committed project of three contexts (shipping downstream of billing, catalog apart) and its script `probe`. */
export interface ProbedProject {
  readonly root: string;
  readonly commit: (file: string, content: string) => void;
  /** `affected <args> --run probe` in `directory`, the project by default. */
  readonly probe: (args: readonly string[], directory?: string) => ProbeRun;
}

export function probedProject(): ProbedProject {
  // npm runs the script: every runner of the pipeline has it, not every one has pnpm.
  const root = committedProject(
    'shop',
    '--context',
    'billing:core',
    '--context',
    'catalog:supporting',
    '--package-manager',
    'npm',
  );

  // Where `probe` writes the selection and the arguments it was run with: outside the project, whose diff it would change.
  const probed = path.join(tempDir('probe'), 'probed.json');

  cli(root, 'generate', 'context', 'shipping', '--classification', 'supporting', '--upstream', 'billing');

  write(
    root,
    'probe.mjs',
    `import fs from 'node:fs';\nfs.writeFileSync(${JSON.stringify(probed)}, JSON.stringify({ affected: process.env.DDD_TS_KIT_AFFECTED, args: process.argv.slice(2) }));\n`,
  );

  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as {
    scripts: Record<string, string>;
  };

  write(
    root,
    'package.json',
    `${JSON.stringify({ ...manifest, scripts: { ...manifest.scripts, probe: 'node probe.mjs' } }, null, 2)}\n`,
  );

  git(root, 'add', '--all');
  git(root, 'commit', '--quiet', '--message', 'feat(shipping): add the context');

  const commit = (file: string, content: string): void => {
    write(root, file, content);
    git(root, 'add', '--all');
    git(root, 'commit', '--quiet', '--message', `chore: change ${file}`);
  };

  const probe = (args: readonly string[], directory = root): ProbeRun => {
    fs.rmSync(probed, { force: true });

    const result = cli(directory, 'affected', ...args, '--run', 'probe');

    return {
      code: result.code,
      stdout: result.stdout,
      run: fs.existsSync(probed) ? (JSON.parse(fs.readFileSync(probed, 'utf8')) as unknown) : undefined,
    };
  };

  return { root, commit, probe };
}
