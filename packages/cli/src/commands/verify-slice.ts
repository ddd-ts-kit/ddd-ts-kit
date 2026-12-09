import { trunkExample } from '../commit/trunk-example';
import { CliError } from '../cli-error';
import { knownCommit } from '../commit/known-commit';
import { readConfig } from '../config';
import { formatSliceVerification } from '../slice/format-slice-verification';
import { verifySlice } from '../slice/verify-slice';
import { defineCommand } from './command';
import { knownContext } from './known-context';
import { stdoutJson } from '../json/stdout-json';

/** Closes a slice before its commit in one command: regenerate, check the changed files, test the context. */
export const verifySliceCommand = defineCommand({
  name: 'verify-slice',
  positionals: '<context>',
  usage: ['ddd-ts-kit verify-slice <context> --base <git-ref>'],
  options: { base: { type: 'string', formerly: 'since' } },
  run(args, io) {
    const root = args.projectRoot;
    const { config } = readConfig(root);
    const context = knownContext(config, args.positionals[0]);
    const since = args.text('base');

    if (since === undefined) {
      throw new CliError(
        'verify-slice checks the files changed since the trunk of the slice.',
        `Name it: \`ddd-ts-kit verify-slice ${context} --base ${trunkExample(root)}\` (the trunk of your briefing).`,
      );
    }

    const sinceCommit = knownCommit(
      root,
      since,
      `Fetch it first (\`git fetch origin\`), or name the trunk of your briefing: \`--base ${trunkExample(root)}\`.`,
    );

    const verification = verifySlice({ root, config, context, since, sinceCommit });

    io.out(args.json ? stdoutJson(verification) : formatSliceVerification(verification));

    return verification.ok ? 0 : 1;
  },
});
