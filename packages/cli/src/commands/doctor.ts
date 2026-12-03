import { CliError } from '../cli-error';
import { readConfig } from '../config';
import { mergeInProgress } from '../merge/merge-in-progress';
import { inDialect } from '../package-manager/in-dialect';
import { diagnose } from '../doctor/diagnose';
import type { DoctorFinding } from '../doctor/doctor-finding';
import { formatDiagnosis } from '../doctor/format-diagnosis';
import { VERSION } from '../version';
import { defineCommand } from './command';
import { stdoutJson } from '../json/stdout-json';

/**
 * What --strict fails on: what the project lacks, and what keeps this checkout from running it.
 * A script written otherwise may be the project's on purpose, a git hook not installed is a state
 * of one clone, the Node `.nvmrc` names is a choice of the team when `engines.node` accepts the
 * running one, a lockfile changed after the install may hold what node_modules has, the
 * generators read the files of the platform flat as well as in their folders, and an override no
 * longer needed forces a version the dependency asks for anyway. A name taken from the root of the
 * kernel, which exports it no longer, fails it: the project does not compile. A move of
 * `--since` fails it whether the compiler names it or not: the list was asked for, each of its
 * lines is a place found, and a move the compiler accepts is the one nothing else will tell.
 */
const STRICT_PROBLEMS: Readonly<Record<DoctorFinding['area'], ReadonlySet<DoctorFinding['problem']>>> = {
  script: new Set(['missing']),
  package: new Set(['missing', 'other version']),
  permission: new Set(['missing']),
  hook: new Set(['missing']),
  guidance: new Set(['missing']),
  folder: new Set(),
  import: new Set(['from the root']),
  move: new Set(['no longer compiles', 'left to do']),
  node: new Set(['unsupported']),
  install: new Set(['missing', 'not installed', 'other version']),
  submodule: new Set(['not initialised']),
  override: new Set(['missing']),
  // A denial may be the team's on purpose; a script left unreviewed by the last bump is not.
  'install-script': new Set(['missing', 'other version']),
};

/**
 * What an upgrade left to do in the project: the scripts, packages, permissions and git hooks this
 * version writes and it lacks; with `--since`, the moves of the versions after the one it leaves
 * that its files still wait for; then what this checkout lacks to run it: Node, dependencies, submodules.
 */
export const doctorCommand = defineCommand({
  name: 'doctor',
  options: { strict: { type: 'boolean' }, since: { type: 'string', value: '<version>' } },
  run(args, io) {
    const root = args.projectRoot;
    const { config } = readConfig(root);
    const since = sinceOf(args.text('since'));
    const findings = diagnose(root, config, since);
    const merge = mergeInProgress(root);
    const line = merge === undefined ? undefined : inDialect(merge, config.stack.packageManager);

    io.out(
      args.json
        ? stdoutJson({
            ...(line === undefined ? {} : { mergeInProgress: line }),
            version: VERSION,
            ...(since === undefined ? {} : { since }),
            findings,
          })
        : `${line === undefined ? '' : `${line}\n\n`}${formatDiagnosis(findings, { version: VERSION, manager: config.stack.packageManager, since })}`,
    );

    return args.flag('strict') && findings.some((finding) => STRICT_PROBLEMS[finding.area].has(finding.problem))
      ? 1
      : 0;
  },
});

/** The version the project leaves, as `--since` writes it (`0.114.1`, `v0.114.1`); refused when it is not one. */
function sinceOf(given: string | undefined): string | undefined {
  if (given !== undefined && !/^v?\d+\.\d+\.\d+$/.test(given)) {
    throw new CliError(
      `--since takes the version of the kit the project leaves, and "${given}" is not one.`,
      'Write it whole, as package.json held it before the upgrade: `ddd-ts-kit doctor --since 0.114.1`.',
    );
  }

  return given?.replace(/^v/, '');
}
