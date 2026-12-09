**English** · [Français](troubleshooting.fr.md)

# Troubleshooting: symptom, cause, command

**Summary.** What stops a first hour with ddd-ts-kit is rarely the code: it is the machine, the
host of the agent or its sandbox. Each row gives the symptom as it is printed, its cause and the
command that gets past it, with the command or the version of [CHANGELOG.md](../../CHANGELOG.md)
that says it. Commands are written for npm: on pnpm, the default of `init`, read `pnpm run
<script>` and `pnpm exec ddd-ts-kit <command>`. For a rule the checker reports, see
[When something is refused](commands.md#when-something-is-refused).

## Before the project exists

| Symptom | Cause | Command | Said by |
|---|---|---|---|
| In Codex, the plugin is installed and its hooks are not trusted yet | the install has two steps there: the plugin, then the trust of its hooks | `/hooks` in Codex, and trust the hooks of `ddd-ts-kit` | the [quick start](../../README.md#quick-start) |
| `On Windows, ddd-ts-kit runs the scripts of the project under WSL 2 only` (exit 2), from `affected --run`, `verify-slice`, `worker-scope`, `story-scope`, `worktree` or `merge-trunk` | outside WSL 2 the package manager is reached through `cmd.exe`, which passes the arguments of a script unescaped | open the project in WSL 2 and run the same command there | the CLI, since 0.100.0 |
| `npm install` warns `EBADENGINE`, or `doctor` reports `engines.node` as `unsupported` | the running Node is older than `engines.node` of the packages, `>=22.12.0` | install Node 22.12 or later (`nvm use` switches to the one `.nvmrc` names), then `npm ci` | npm, since 0.106.0; `doctor` |
| `pnpm install` does not start: pnpm is not on the machine | `init` without a flag takes pnpm, and Node 25 and later ship no corepack | `npm install --global pnpm`, once per machine; or `npx ddd-ts-kit init --package-manager npm` | the [README](../../README.md#what-the-agent-runs-and-the-path-without-the-plugin), 0.106.0 |
| `init` ends with `This directory is no git repository: git init comes first`, or `hooks:install` fails | `init` creates no repository, and the git hooks and the first commit need one | `git init`, then `npm run hooks:install` | `init`, since 0.105.0 |
| `doctor` reports `hook git repository` as `missing` | the same: no repository, so the hooks could not be read | `git init`, then `npm run hooks:install` | `doctor`, since 0.106.0 |
| `doctor` reports the hook `pre-commit` as `not installed` | this clone never installed the hooks of `lefthook.yml` | `npm run hooks:install`, once per clone: every worktree shares them | `doctor` |
| `<path> is not inside a git repository.`, from a command that opens a worktree | a worktree is cut from a commit | `git init` and a first commit | the CLI |

## In a session of the agent

| Symptom | Cause | Command | Said by |
|---|---|---|---|
| The session start says `The CLI is not installed in this project` | `ddd-ts-kit` is not a dependency of the project | `npm i -D ddd-ts-kit` (`pnpm add -D ddd-ts-kit`) | the hook of the plugin |
| The session start says `The dependencies are not installed here` | a clone or a worktree without its install | `npm ci` (`pnpm install --frozen-lockfile`), never an install that names a package | the hook of the plugin |
| The session start says `Version gap: this plugin describes ddd-ts-kit <x>, the project has <y> installed` | the plugin is updated apart from the lockfile | an older project: upgrade `ddd-ts-kit` and every `@ddd-ts-kit/*` package together, then `npx ddd-ts-kit doctor`; a newer project: update the plugin | the hook of the plugin |
| `init` exits 3 and lists files under `unwritable` (`.claude/settings.json`, `.claude/hooks/`) | the sandbox of the agent protects these paths; every other file is written | the owner runs the `init` command of the closing note from a terminal outside the sandbox: it writes these and keeps the rest | `init`, since 0.95.0; [creating the project under the sandbox](agent-sandbox.md#creating-the-project-under-the-sandbox) |
| `The database at <host>:<port> cannot be reached from this session.` (exit 3), from `prisma-generate` or `typeorm-generate` | a sandboxed command cannot open a connection to the database; or the database is stopped | stopped: `npm run infra:up`, then the same command; under the sandbox: the owner or the CI runs it from a terminal | the CLI, since 0.97.0; [the database under the sandbox](agent-sandbox.md#the-database-under-the-sandbox) |
| A headless `claude -p` prints `Ignoring N permissions.allow entries` on stderr | the `allow` rules of the project apply only in a workspace trusted on the machine; `deny` and `ask` still apply | open the project once in Claude Code, or set `hasTrustDialogAccepted` for its root in `~/.claude.json` | 0.96.0; [the trust of the workspace](agent-sandbox.md#the-allow-list-and-the-trust-of-the-workspace) |
| `error: "CancelOrder" uses "cancel", which the glossary of src/contexts/ordering/CONTEXT.md does not define.` | a name comes from the glossary of its context, written before the code | the same command with `--term "Cancel=<what it means for the business>"` | `generate`; [When something is refused](commands.md#when-something-is-refused) |

## Running the application

| Symptom | Cause | Command | Said by |
|---|---|---|---|
| `npm run infra:up` fails: Docker is not installed, or not running | `infra:up` starts the database of the application in Docker | start Docker, then `npm run infra:up`; the tests of the default stack need none, they run on a PostgreSQL in process | the [README](../../README.md#quick-start) |
| `npm run infra:up --profile observability` fails with `unknown flag: --profile` | the flag goes before `up` | `docker compose --profile observability up -d --wait` (the same for `identity` and `errors`) | 0.103.0 |
| The application refuses to start: `NODE_ENV must be development or test` (`--authn none`) or `NODE_ENV must be set` (`--authz rebac`) | the development header and the in-memory store of relations run in development and test only, and an unset `NODE_ENV` says neither | `cp .env.example .env`, which holds `NODE_ENV=development` | the generated `load-config.ts`, since 0.103.0 and 0.108.0 |
| On pnpm with `--broker kafka`, the Kafka client does not load; or `doctor` reports `install-script <package>` | pnpm runs an install script only when `allowBuilds` of `pnpm-workspace.yaml` names its package; `init` writes it since 0.96.0, and a bump leaves it to review | read what the script of the installed version does, write `'<package>@<version>': true` in `allowBuilds`, then `pnpm rebuild <package>` (npm: `npm install-scripts approve <package>`, then `npm rebuild <package>`) | `doctor`, 0.96.0 |
| After a clone with CRLF line ends (`core.autocrlf=true`), `check` reports `clean/braces` on code nobody edited and `docs --check` lists every page as stale | a kit older than 0.104.0 read the files with LF only | upgrade `ddd-ts-kit` and every `@ddd-ts-kit/*` package together | 0.104.0 |

## When no row fits

`npx ddd-ts-kit doctor` compares the project with what its version of the kit expects (the Node,
the install, the hooks, the scripts) and prints a `fix:` line under each finding.
`npx ddd-ts-kit explain <rule-id>` gives the reason of a rule and one example each way. An
`internal error of ddd-ts-kit <version>` (exit 4) is never a mistake of yours: report it at
<https://github.com/ddd-ts-kit/ddd-ts-kit/issues> with the command.

## See also

- [Sandboxing coding agents](agent-sandbox.md): what the sandbox of the agent protects, and what the owner runs
- [Which command, when](commands.md)
- [Versions and stability](../versioning.md#upgrading): upgrading the kit
