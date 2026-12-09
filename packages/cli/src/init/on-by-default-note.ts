import type { Config } from '../config';
import { inDialect } from '../package-manager/in-dialect';
import type { StackOptions } from './stack/stack-options';

/** A capability a new project has without asking for it, with the flag of `init` that leaves it out. */
interface OptOut {
  readonly what: string;
  readonly flag: string;
  readonly isOn: (stack: Config['stack']) => boolean;
  readonly asked: (options: StackOptions) => string | undefined;
}

const OPT_OUTS: readonly OptOut[] = [
  {
    what: 'the audit trail',
    flag: '--audit off',
    isOn: ({ audit }) => audit === 'on',
    asked: ({ audit }) => audit,
  },
  {
    what: 'the requests of a data subject and their `privacy:*` scripts',
    flag: '--privacy off',
    isOn: ({ privacy }) => privacy === 'on',
    asked: ({ privacy }) => privacy,
  },
  {
    what: 'the forms served at /forms',
    flag: '--forms off',
    isOn: ({ forms }) => forms === 'on',
    asked: ({ forms }) => forms,
  },
  {
    what: 'file storage in a local directory',
    flag: '--storage none',
    isOn: ({ storage }) => storage === 'local',
    asked: ({ storage }) => storage,
  },
];

/**
 * What a new project holds that no flag asked for, in one note: each capability with the flag
 * that leaves it out, then what is written whatever the flags. Nothing when every capability
 * that has a flag was chosen on the command line and the stack keeps no work of its own.
 */
export function onByDefaultNote(config: Config, options: StackOptions): string[] {
  const { events, queue, ci } = config.stack;
  const optOuts = OPT_OUTS.filter(({ isOn, asked }) => isOn(config.stack) && asked(options) === undefined);
  const purges = events === 'outbox' || queue !== 'memory' ? ['the nightly purges of the platform (housekeeping)'] : [];
  const atNight = ci === 'none' ? '' : ', run by the pipeline at night';
  const always = [...purges, `mutation testing with Stryker (\`npm run test:mutation\`${atNight})`];
  const written = `Written with no flag of their own: ${always.join(', ')}.`;

  const withFlag =
    optOuts.length === 0
      ? ''
      : `On by default, each with the flag of \`init\` that leaves it out: ${optOuts.map(({ what, flag }) => `${what} (${flag})`).join(', ')}. `;

  return [`${withFlag}${inDialect(written, config.stack.packageManager)}`];
}
