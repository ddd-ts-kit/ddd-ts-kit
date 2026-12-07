#!/usr/bin/env bash
# The fixture of every case: the scheduling example of the repository, copied into the empty
# workspace of the run, with the node_modules of the repository linked so that `npx ddd-ts-kit`
# is the CLI built in packages/cli/dist (`npm run build` first), and a git repository with one
# commit so that a case can plant a change and a session can diff or commit. Sourced by the
# fixture.sh of a case, which plants what the case needs after it.
set -euo pipefail

lib="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo="$(cd "$lib/../../.." && pwd)"

if [ ! -f "$repo/packages/cli/dist/bin.js" ]; then
  echo "The CLI is not built: run \`npm run build\` at $repo first." >&2
  exit 1
fi

cp -R "$repo/examples/scheduling/." .
rm -rf node_modules .worktrees .ddd-ts-kit
ln -s "$repo/node_modules" node_modules

# In the repository the example leans on the monorepo: its biome.json extends the root one
# (`"extends": "//"`), and its kit scripts reach the CLI and their state by `../../`. The copy
# stands alone: the settings of the root become its own, the CLI is the one of this repository by
# its absolute path, and the state of the kit scripts stays in the copy's .git, which no tool reads.
cp "$repo/biome.json" biome.json
node - "$repo" <<'STANDALONE'
const fs = require('node:fs');
const repo = process.argv[2];
// A string literal in the quotes the formatter of the example writes.
const literal = (text) => `'${text.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
const cli = ["path.resolve(root, '../../packages/cli/dist/bin.js')", literal(`${repo}/packages/cli/dist/bin.js`)];
const state = ["path.resolve(root, '../../node_modules/.cache/ddd-ts-kit-example')", "path.join(root, '.git', 'ddd-ts-kit-example')"];

for (const [file, places] of [['scripts/kit.mjs', [cli, state]], ['scripts/measure-tooling.mjs', [state]]]) {
  let text = fs.readFileSync(file, 'utf8');

  for (const [relative, standalone] of places) {
    if (!text.includes(relative)) {
      throw new Error(`${file} no longer holds ${relative}: update plugin/evals/lib/scheduling-example.sh`);
    }
    text = text.replace(relative, () => standalone);
  }
  fs.writeFileSync(file, text);
}
STANDALONE

git init --quiet --initial-branch main
git -c user.name=Eval -c user.email=eval@example.com -c commit.gpgsign=false add --all
git -c user.name=Eval -c user.email=eval@example.com -c commit.gpgsign=false commit --quiet --message 'chore: the scheduling example'
