# `--headless`: the specification without an owner

Read before phase 0 when the story was started with `--headless`.

With `--headless` among the arguments of the skill (a job on the merge of an accepted intent, or a session
nobody attends), nobody answers at phase 1. Run phases 0 to 4 of the skill, with these
differences: phase 0 is `npx ddd-ts-kit story-scope <code> --headless`, which records in
`.ddd-ts-kit/story.json` that nobody attends this session; every question that changes an artefact is written under `## Open questions` of
the story file, each with its recommended option, taken provisionally and marked
`(provisional, headless)` where it lands (a criterion, a row, a line of the design, a decision
`D<n>`); a boundary, a new context or a relationship pattern is written there too, with no
option taken, and the rows that depend on it wait. The acceptance is written and locked as at
phase 4; the build gate stays closed: no phase 5, no code. Commit, push, and `gh pr create`
with the criteria, then the list of `## Open questions`, as the body, `## Origin` at its top. The owner answers in
the review, the pull request merges with the answers written into the story file, and the
build phase starts from them in a session that runs `/ddd-ts-kit:story <code>` again, which finds
the worktree and the answers: its `story-scope` of phase 0, run without `--headless`, removes
the mark, and the guard holds that session to its report. Then stop, build nothing: the guard
lets a story opened with `--headless` end once its build gate is met, and refuses the end
before, as for any story.
