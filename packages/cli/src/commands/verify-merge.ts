import { formatMergeVerification } from '../merge/lost/format-merge-verification';
import { verifyMerges } from '../merge/lost/verify-merges';
import { defineCommand } from './command';
import { stdoutJson } from '../json/stdout-json';

/** What `--warn` adds under the findings, while the check reaches projects as a warning first. */
const WARN_ONLY_NOTE =
  'warning only (--warn): what a merge lost does not block yet, a later minor version makes it block the push; `npx ddd-ts-kit verify-merge` alone exits 1 on it.';

/**
 * Reports what the merges of a branch lost: the lines one side added and the result dropped,
 * the rows no longer done, the tests, specs and migrations gone, the conflict markers left.
 * Then the migrations of the branch that do not follow the trunk's: one that sorts before its
 * last migration, one the journal of drizzle-kit does not list. Exits 1 on an error; `--warn`
 * (the same report, as the pre-push hook runs it) exits 0 on what a merge lost, and still 1 on
 * a migration out of order. Silent and 0 with nothing to say.
 */
export const verifyMergeCommand = defineCommand({
  name: 'verify-merge',
  positionals: '[<commit>]',
  options: {
    base: { type: 'string', value: '<git-ref>', formerly: 'since' },
    theirs: { type: 'string', value: '<git-ref>' },
    'merge-base': { type: 'string', value: '<commit>' },
    warn: { type: 'boolean' },
  },
  run(args, io) {
    const [commit] = args.positionals;
    const mergeBase = args.text('merge-base');

    const verification = verifyMerges({
      root: args.projectRoot,
      ...(commit === undefined ? {} : { commit }),
      ...sinceAndTheirs(args.texts(['base', 'theirs'])),
      ...(mergeBase === undefined ? {} : { mergeBase }),
    });

    const warnOnly = args.flag('warn');
    const report = args.json ? stdoutJson(verification) : formatMergeVerification(verification);
    const softened = verification.errorCount > verification.migrations.length;
    const note = warnOnly && !args.json && softened ? `\n${WARN_ONLY_NOTE}` : '';

    if (report !== '') {
      io.out(`${report}${note}`);
    }

    return verification.ok || (warnOnly && verification.migrations.length === 0) ? 0 : 1;
  },
});

/** What `--base` and `--theirs` ask of the check: `--base` is the ref the merges are listed since. */
function sinceAndTheirs({ base, theirs }: { readonly base?: string; readonly theirs?: string }): {
  since?: string;
  theirs?: string;
} {
  return { ...(base === undefined ? {} : { since: base }), ...(theirs === undefined ? {} : { theirs }) };
}
