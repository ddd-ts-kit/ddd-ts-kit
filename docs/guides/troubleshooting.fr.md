[English](troubleshooting.md) · **Français**
<!-- translation-of: troubleshooting.md sha256:5cc45a83ff7fe737 -->

# Dépannage : symptôme, cause, commande

**Résumé.** Ce qui arrête une première heure avec ddd-ts-kit est rarement le code : c'est la
machine, l'hôte de l'agent ou son bac à sable. Chaque ligne donne le symptôme tel qu'il s'affiche,
sa cause et la commande qui le lève, avec la commande ou la version de
[CHANGELOG.md](../../CHANGELOG.md) qui le dit. Les commandes sont écrites pour npm : sous pnpm, le
choix par défaut d'`init`, lisez `pnpm run <script>` et `pnpm exec ddd-ts-kit <command>`. Pour une
règle que le *checker* signale, voyez
[Quand quelque chose est refusé](commands.fr.md#quand-quelque-chose-est-refusé).

## Avant que le projet existe

| Symptôme | Cause | Commande | Dit par |
|---|---|---|---|
| Dans Codex, le *plugin* est installé et ses *hooks* ne sont pas encore approuvés | l'installation y a deux étapes : le *plugin*, puis l'approbation de ses *hooks* | `/hooks` dans Codex, et approuver les *hooks* de `ddd-ts-kit` | le [démarrage rapide](../../README.fr.md#démarrage-rapide) |
| `On Windows, ddd-ts-kit runs the scripts of the project under WSL 2 only` (code de sortie 2), depuis `affected --run`, `verify-slice`, `worker-scope`, `story-scope`, `worktree` ou `merge-trunk` | hors de WSL 2, le gestionnaire de *packages* est atteint par `cmd.exe`, qui passe les arguments d'un script sans les échapper | ouvrir le projet dans WSL 2 et y lancer la même commande | la CLI, depuis 0.100.0 |
| `npm install` avertit `EBADENGINE`, ou `doctor` signale `engines.node` comme `unsupported` | le Node en cours est plus ancien que le `engines.node` des *packages*, `>=22.12.0` | installer Node 22.12 ou ultérieur (`nvm use` passe à celui que nomme `.nvmrc`), puis `npm ci` | npm, depuis 0.106.0 ; `doctor` |
| `pnpm install` ne démarre pas : pnpm n'est pas sur la machine | `init` sans option prend pnpm, et Node 25 et ultérieur ne livrent plus corepack | `npm install --global pnpm`, une fois par machine ; ou `npx ddd-ts-kit init --package-manager npm` | le [README](../../README.fr.md#ce-que-lagent-exécute-et-le-chemin-sans-le-plugin), 0.106.0 |
| `init` se termine par `This directory is no git repository: git init comes first`, ou `hooks:install` échoue | `init` ne crée pas de dépôt, et les *hooks* git et le premier *commit* en demandent un | `git init`, puis `npm run hooks:install` | `init`, depuis 0.105.0 |
| `doctor` signale `hook git repository` comme `missing` | la même : pas de dépôt, donc les *hooks* n'ont pas pu être lus | `git init`, puis `npm run hooks:install` | `doctor`, depuis 0.106.0 |
| `doctor` signale le *hook* `pre-commit` comme `not installed` | ce clone n'a jamais installé les *hooks* de `lefthook.yml` | `npm run hooks:install`, une fois par clone : tous les *worktrees* les partagent | `doctor` |
| `<path> is not inside a git repository.`, depuis une commande qui ouvre un *worktree* | un *worktree* est coupé depuis un *commit* | `git init` et un premier *commit* | la CLI |

## Dans une session de l'agent

| Symptôme | Cause | Commande | Dit par |
|---|---|---|---|
| Le début de session dit `The CLI is not installed in this project` | `ddd-ts-kit` n'est pas une dépendance du projet | `npm i -D ddd-ts-kit` (`pnpm add -D ddd-ts-kit`) | le *hook* du *plugin* |
| Le début de session dit `The dependencies are not installed here` | un clone ou un *worktree* sans son installation | `npm ci` (`pnpm install --frozen-lockfile`), jamais une installation qui nomme un *package* | le *hook* du *plugin* |
| Le début de session dit `Version gap: this plugin describes ddd-ts-kit <x>, the project has <y> installed` | le *plugin* se met à jour à part du fichier de verrouillage | un projet plus ancien : mettre à jour `ddd-ts-kit` et chaque *package* `@ddd-ts-kit/*` ensemble, puis `npx ddd-ts-kit doctor` ; un projet plus récent : mettre à jour le *plugin* | le *hook* du *plugin* |
| `init` sort avec le code 3 et liste des fichiers sous `unwritable` (`.claude/settings.json`, `.claude/hooks/`) | le bac à sable de l'agent protège ces chemins ; tous les autres fichiers sont écrits | le responsable du projet lance la commande `init` de la note finale depuis un terminal hors du bac à sable : elle écrit ceux-là et garde le reste | `init`, depuis 0.95.0 ; [créer le projet sous le bac à sable](agent-sandbox.fr.md#créer-le-projet-sous-le-bac-à-sable) |
| `The database at <host>:<port> cannot be reached from this session.` (code de sortie 3), depuis `prisma-generate` ou `typeorm-generate` | une commande sous bac à sable ne peut pas ouvrir de connexion vers la base de données ; ou la base est arrêtée | arrêtée : `npm run infra:up`, puis la même commande ; sous le bac à sable : le responsable du projet ou la CI la lance depuis un terminal | la CLI, depuis 0.97.0 ; [la base de données sous le bac à sable](agent-sandbox.fr.md#la-base-de-données-sous-le-bac-à-sable) |
| Un `claude -p` sans interface affiche `Ignoring N permissions.allow entries` sur stderr | les règles `allow` du projet ne s'appliquent que dans un espace de travail approuvé sur la machine ; `deny` et `ask` s'appliquent toujours | ouvrir le projet une fois dans Claude Code, ou régler `hasTrustDialogAccepted` pour sa racine dans `~/.claude.json` | 0.96.0 ; [la confiance dans l'espace de travail](agent-sandbox.fr.md#la-liste-dautorisations-et-la-confiance-dans-lespace-de-travail) |
| `error: "CancelOrder" uses "cancel", which the glossary of src/contexts/ordering/CONTEXT.md does not define.` | un nom vient du glossaire de son contexte, écrit avant le code | la même commande avec `--term "Cancel=<what it means for the business>"` | `generate` ; [Quand quelque chose est refusé](commands.fr.md#quand-quelque-chose-est-refusé) |

## Lancer l'application

| Symptôme | Cause | Commande | Dit par |
|---|---|---|---|
| `npm run infra:up` échoue : Docker n'est pas installé, ou pas démarré | `infra:up` démarre la base de données de l'application dans Docker | démarrer Docker, puis `npm run infra:up` ; les tests de la *stack* par défaut n'en ont pas besoin, ils tournent sur un PostgreSQL en processus | le [README](../../README.fr.md#démarrage-rapide) |
| `npm run infra:up --profile observability` échoue avec `unknown flag: --profile` | l'option se place avant `up` | `docker compose --profile observability up -d --wait` (de même pour `identity` et `errors`) | 0.103.0 |
| L'application refuse de démarrer : `NODE_ENV must be development or test` (`--authn none`) ou `NODE_ENV must be set` (`--authz rebac`) | l'en-tête de développement et le stockage en mémoire des relations ne tournent qu'en développement et en test, et un `NODE_ENV` absent ne dit ni l'un ni l'autre | `cp .env.example .env`, qui contient `NODE_ENV=development` | le `load-config.ts` généré, depuis 0.103.0 et 0.108.0 |
| Sous pnpm avec `--broker kafka`, le client Kafka ne se charge pas ; ou `doctor` signale `install-script <package>` | pnpm ne lance un script d'installation que si `allowBuilds` de `pnpm-workspace.yaml` nomme son *package* ; `init` l'écrit depuis 0.96.0, et une montée de version le laisse à relire | lire ce que fait le script de la version installée, écrire `'<package>@<version>': true` dans `allowBuilds`, puis `pnpm rebuild <package>` (npm : `npm install-scripts approve <package>`, puis `npm rebuild <package>`) | `doctor`, 0.96.0 |
| Après un clone aux fins de ligne CRLF (`core.autocrlf=true`), `check` signale `clean/braces` sur du code que personne n'a modifié et `docs --check` liste chaque page comme périmée | un kit antérieur à 0.104.0 lisait les fichiers avec LF seulement | mettre à jour `ddd-ts-kit` et chaque *package* `@ddd-ts-kit/*` ensemble | 0.104.0 |

## Quand aucune ligne ne convient

`npx ddd-ts-kit doctor` compare le projet à ce qu'attend sa version du kit (le Node,
l'installation, les *hooks*, les scripts) et affiche une ligne `fix:` sous chaque constat.
`npx ddd-ts-kit explain <rule-id>` donne la raison d'une règle et un exemple dans chaque sens. Une
`internal error of ddd-ts-kit <version>` (code de sortie 4) n'est jamais une erreur de votre
part : signalez-la sur <https://github.com/ddd-ts-kit/ddd-ts-kit/issues> avec la commande.

## Voir aussi

- [Isoler les agents de code](agent-sandbox.fr.md) : ce que protège le bac à sable de l'agent, et ce que lance le responsable du projet
- [Quelle commande, quand](commands.fr.md)
- [Versions et stabilité](../versioning.fr.md#mettre-à-jour) : mettre à jour le kit
