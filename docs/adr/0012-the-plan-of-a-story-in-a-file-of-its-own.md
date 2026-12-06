**English** · [Français](0012-the-plan-of-a-story-in-a-file-of-its-own.fr.md)

# ADR-0012: the plan of a story in a file of its own, archived when the story closes

## Decision

- The rows of a story or a milestone live in `docs/architecture/slices/<code>.md` (`US5.md` for the rows `US5.*`), with the eight columns of the table and the rule lines under it, as `docs/architecture/slices.md` held them. A new story writes its rows there.
- Every command that reads the plan reads `slices.md`, when a project still has it, and every file of `slices/` as one plan, through one module (`packages/cli/src/progress/plan-files.ts`): `status`, `plan-waves`, `worker-scope` and the briefing, `story`, `story-check`, `stories`, `cited`, `acceptance`, `generate acceptance`, `verify-slice`, `verify-merge` and `merge-trunk`. A translation (`US5.fr.md`) is not read. An id two rows carry across the files is refused as it was in one file.
- `story-check <code>`, once it exits 0, moves the plan of the story to `docs/architecture/slices/archive/<code>.md`: its file with `git mv`, or its rows and rule lines taken out of `slices.md`. The move is left in the working tree, for the commit that closes the story, and said in the output; `--dry-run` says it and moves nothing.
- The archive is read only where an id must resolve: a dependency on an archived row is a done dependency (`status`, `plan-waves`, `worker-scope`), an archived id may not be taken again (`status`, `plan-waves`), and `cited --rows`, `story`, `acceptance` and `story-check` find the rows of a closed story. `status --archived` lists them. `verify-merge` reads every file of the plan, the archive with them, as one plan: a row moved to the archive is the same row.
- A project whose plan is one file is read as before. `ddd-ts-kit apply-moves --since <version>` splits it by the code of each row id (`plan-per-story` in the table of the moves), leaving in `slices.md` what is not a row of a story.

## Why

Measured on `examples/scheduling` with the CLI of this change, before and after its own move through `apply-moves` (the commands: `status`, `plan-waves`, `worker-scope identity --rows M1.11 --dry-run`):

| | before: one `slices.md` | after: `slices.md` and `slices/M1.md` |
|---|---|---|
| lines of the plan | 107 | 114 (44 + 70; 7 lines of titles and links added) |
| rows done | 9 of 39 (23 percent) | 9 of 39 |
| lines of the plan `status` and `plan-waves` read | 107 | 114 |
| lines `status` prints | 49 | 49 |
| lines `plan-waves` prints | 114 | 114 |
| lines of the briefing of `worker-scope` | 63 | 63 |

The example plans one milestone, M1, open: the move changes nothing it reads, and the outputs are the same line for line but for the file named. The gain comes with the archive: once `story-check M1` closes it, `status` and `plan-waves` read the 44 lines of `slices.md` and the open stories, not the 70 of M1 (not run: M1 is open). A project that delivered many stories reads the stories under way, not every story it ever had.

The merge, measured on the same plan: two branches each add the two rows of a story of their own and one rule line, the way `plan-slices` writes them (at the end of the table and at the end of the rules), then the branch brings the trunk in.

| | `git merge` | `merge-trunk` |
|---|---|---|
| one file, rows and rule lines | 1 conflicted path, `slices.md` | the rows merge, the text around the tables changed on both sides: 1 path left to a person, exit 1 |
| one file, rows only | 1 conflicted path | settled row by row, 0 left, exit 0 |
| a file per story | no conflict | nothing to settle |

Two stories planned in one file conflict at every merge, and the row merge of `merge-trunk` settles it only when no other line moved. Two stories in two files never meet.

## What it costs

- More files: one per story, two with a translation (the example now has `slices/M1.md` and `slices/M1.fr.md`), and one more per closed story in the archive.
- A reader who looks for "the plan" in one place finds a folder: `slices.md` keeps what the stories share (in the example, the intro and the table of permissions), the rows are elsewhere. The commands name the files they read (`Slices (docs/architecture/slices.md, docs/architecture/slices/M1.md)`).
- `story-check` writes: it was a read. The guard reads it as a write unless `--dry-run`, and the reminder of the plugin calls it with `--dry-run`.
- A row moved to the archive changes the path of its rule lines: each relative link is written again from its new place, by the move.
- `status --json` names `slices.files` where it named `slices.file`.

## What would reverse it

A plan whose stories are planned and closed together (one milestone at a time, as the example), where the archive never moves a file before the whole plan is done: the folder then costs files and gains nothing. Or a merge of the plan that settles the text around the tables as it settles the rows, which would take the conflicts of one file away without a folder.
