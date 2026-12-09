import { CI_EXTRAS } from './ci-extras';
import { CI_UPDATES } from './ci-updates';
import type { CommitLimitProblem } from './commit-limit-problems';
import { isRecord } from './values/is-record';

const KNOWN = Object.keys(CI_EXTRAS);

/** What the raw `ci` value of a config says that no pipeline does. */
export function ciExtraProblems(value: unknown): CommitLimitProblem[] {
  if (value === undefined) {
    return [];
  }

  const updates = isRecord(value) ? value['updates'] : undefined;
  // A config that only names its robot holds no list of extras, and needs none.
  const extras = isRecord(value) ? (value['extras'] ?? (updates === undefined ? undefined : [])) : undefined;

  if (!Array.isArray(extras)) {
    return [
      {
        key: 'ci',
        message: '"ci" is not an object holding a list "extras": no extra job is read from it.',
        fix: `Write it as { "extras": [] }, naming any of: ${KNOWN.join(', ')}; or remove it.`,
      },
    ];
  }

  const unknown = extras
    .filter((extra) => typeof extra !== 'string' || !KNOWN.includes(extra))
    .map((extra) => ({
      key: 'extras',
      message: `"ci.extras" names ${JSON.stringify(extra)}, which is no extra job of the pipeline.`,
      fix: `Use only: ${KNOWN.join(', ')} (docs/CONFIG.md says what each one needs).`,
    }));

  return [...unknown, ...updatesProblems(updates)];
}

/** A robot the kit does not write is read as the default: the config says something no `init` does. */
function updatesProblems(updates: unknown): CommitLimitProblem[] {
  const known: readonly unknown[] = CI_UPDATES;

  if (updates === undefined || known.includes(updates)) {
    return [];
  }

  return [
    {
      key: 'updates',
      message: `"ci.updates" is ${JSON.stringify(updates)}, which names no way to update the dependencies: it is read as "platform".`,
      fix: `Use one of: ${CI_UPDATES.join(', ')}; or remove it.`,
    },
  ];
}
