/** The header and the separator of a slices table. */
const PLAN_HEADER =
  '| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |\n|---|---|---|---|---|---|---|---|\n';

/** The move of `slices.md` to a file per story: a project that waits for it, and one that made it, its rows without a code left. */
export const PLAN_PER_STORY = {
  waiting: {
    files: {
      'docs/architecture/slices.md': `# Slices\n\n${PLAN_HEADER}| M1.01 | billing | skeleton | Invoice | x | | conductor | done |\n| M1.02 | billing | slice | Issue | x | M1.01 | billing | todo |\n| US2.01 | billing | slice | Cancel | x | | billing | todo |\n`,
    },
  },
  places: ['docs/architecture/slices.md:5', 'docs/architecture/slices.md:7'],
  done: {
    files: {
      'docs/architecture/slices.md': `# Slices\n\nOwners are contexts.\n\n${PLAN_HEADER}| 7 | billing | slice | Unnumbered | x | | billing | todo |\n`,
      'docs/architecture/slices/US2.md': `# US2\n\n${PLAN_HEADER}| US2.01 | billing | slice | Cancel | x | | billing | todo |\n`,
    },
  },
};
