[English](CONTRIBUTING.md) · **Français**
<!-- translation-of: CONTRIBUTING.md sha256:8f840640c0b8d9ca -->

# Contribuer

Merci de prendre ce temps. ddd-ts-kit se construit en public, et chaque contribution compte : un
signalement de bug avec sa reproduction, une coquille, une traduction, un test, un adaptateur,
une règle. Cette page dit comment commencer, puis les règles que suit chaque changement.

## Votre première contribution

1. **Choisir un sujet.** Les issues étiquetées
   [good first issue](https://github.com/ddd-ts-kit/ddd-ts-kit/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)
   ne demandent pas de connaître le checker en profondeur ; celles étiquetées
   [help wanted](https://github.com/ddd-ts-kit/ddd-ts-kit/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22)
   sont plus grandes. Dites sur l'issue que vous la prenez, pour que deux personnes ne fassent
   pas le même travail. Pour une idée qui n'a pas encore d'issue, ouvrez d'abord une
   [discussion](https://github.com/ddd-ts-kit/ddd-ts-kit/discussions) ou une proposition.
2. **Installer.** Forkez le dépôt, clonez-le, et lancez les commandes ci-dessous : ce sont
   celles que lance la CI. Node 22.12 ou ultérieur.
3. **Changer, puis vérifier ce que vous avez touché.** Un changement de documentation demande
   `npm run check:dashes`, `npm run docs:translations` et, s'il contient un exemple de code
   vérifié, `npm run docs:samples` ; un changement de code demande la construction, les tests et
   le lint. Chaque package est tenu à 100 % de ses lignes (`vitest.config.ts`) : le nouveau code
   vient avec ses specs. Une vérification qu'aucune spec ne peut atteindre est retirée, ou laissée hors
   de la mesure dans [l'enregistrement de décision de la mesure](docs/adr/0001-lines-left-out-of-the-coverage-measure.fr.md),
   jamais déplacée sur une ligne déjà exécutée. Les *hooks* du plugin sont tenus à 100 % de leurs lignes, branches
   et fonctions (`npm run test:plugin`) : une branche qu'aucun test n'atteint le fait échouer, et
   une branche qu'aucune entrée de *hook* ne peut atteindre est retirée. La garde, c'est
   `plugin/hooks/guard.mjs`, l'entrée qui tient les modes et l'ordre des règles, et les modules à
   côté, chacun ouvrant sur ce qu'il tient ; tous sont chargés avec elle, sauf `shell-commands.mjs`
   et `builder-runs.mjs`, chargés quand un appel en a besoin. Une règle est une ligne
   `{ id, applies?, reason }` d'une table que lit `firstRefusal` (`rule-table.mjs`) : l'ordre est celui
   de la table, dans l'entrée pour une écriture et dans `shell-rules.mjs` pour une commande. Le tableau
   de la couverture nomme le fichier,
   pas la branche : `node pipeline/monorepo/uncovered-branches.mjs coverage/plugin.lcov` nomme chaque
   branche que le passage n'a pas prise, depuis le lcov qu'il a écrit.
4. **Ouvrir une pull request.** Son titre est un sujet de commit conventionnel ; son modèle
   demande ce qui change, pourquoi, et comment cela a été vérifié. Chaque pull request est relue
   par le mainteneur.

Les contributions particulièrement bienvenues :

- un adaptateur pour un broker, un ORM, un framework HTTP ou une bibliothèque de validation que
  le kit ne prend pas encore en charge : il implémente le port et passe la suite de contrat de
  ce port ;
- des tests pour les branches d'un package qu'aucune spec ne prend encore ;
- la documentation : une page qui vous a paru obscure, un exemple qui manque, une traduction ;
- un retour d'un vrai projet : ce qui a tenu, ce qui a gêné, dans les
  [Discussions](https://github.com/ddd-ts-kit/ddd-ts-kit/discussions).

Vous n'écrivez pas le français ? Dites-le dans la pull request : le mainteneur peut écrire la
page française dans la même pull request.

## Commandes

```bash
npm ci
npm run build
npm test
npm run lint
npm run format:check
node packages/cli/dist/bin.js check --self
npm run check:dashes
npm run check:parity
npm run docs:translations
npm run docs:samples
npm run test:plugin
```

`npm run lint` est ESLint avec un cache par contenu (`.eslintcache/`, 1 à 2 secondes quand rien n'a changé). Le hook de
pre-commit et le job Lint d'une pull request lancent Oxlint à la place (`npm run lint:oxlint`, avec les types, les
règles du kit chargées comme plugin JS, configuré par `.oxlintrc.json`) ; la file de fusion, le trunk et la nuit
lancent ESLint sur tout l'arbre, qui porte aussi `no-unsafe-enum-assignment`, et le job d'essai compare les deux. Le
job Lint d'une pull request lance aussi ESLint sur les fichiers qu'elle change, pour que la file n'y signale rien que
la pull request n'ait signalé ; ce qu'elle peut encore signaler est ce que le trunk a apporté depuis (un fichier qui
dépasse sa limite d'une ligne une fois les deux changements réunis), ce pour quoi une file existe. Un changement de
`eslint.config.mjs` atteint `.oxlintrc.json` dans le même commit. Vitest garde les modules transformés des sources dans
`node_modules/.vitest-cache` (actif par défaut, ignoré par git, non conservé par la pipeline) : il rend une deuxième
exécution d'un package environ 40 pour cent plus rapide, et `rm -rf node_modules/.vitest-cache` le vide.

`zero-violation.spec.ts` et `formatted.spec.ts` génèrent chaque pile : ils ne tournent que dans les
tranches de bout en bout (`DDD_TS_KIT_E2E=1`), ni dans `npm test` ni dans le *hook* `pre-push`.

### Les commandes lourdes sur une station de travail

Une exécution de la suite unitaire, de la suite d'intégration ou d'une famille de specs de bout en
bout prend 2,5 à 7 Go, et plusieurs à la fois (plusieurs sessions de code, un *hook*
`pre-push` à côté d'une exécution) ont déjà fait redémarrer un poste. Deux choses les bornent :

- **Un verrou pour la machine.** Les scripts `ci:test:*` et l'étape unitaire du *hook* `pre-push`
  passent par `pipeline/monorepo/heavy-lock.sh`, qui tient l'une de deux places (des fichiers de
  verrou dans `$XDG_RUNTIME_DIR`, `DDD_TS_KIT_HEAVY_SLOTS` change le nombre) : une troisième
  commande lourde attend une place et le dit, au lieu d'ajouter sa mémoire aux autres. Toute autre
  commande lourde y passe à la main, une exécution de Stryker sur l'exemple par exemple :
  `bash pipeline/monorepo/heavy-lock.sh npm run test:mutation`. Dans un *pipeline* (`CI` défini),
  ou sans `flock`, la commande s'exécute aussitôt.
- **Deux travailleurs Vitest dans les scripts de bout en bout.** `ci:test:e2e`,
  `ci:test:e2e:stacks` et les autres scripts `ci:test:*` des familles démarrent
  `VITEST_MAX_WORKERS=2` : les projets qu'ils génèrent ne prennent pas chacun la moitié des cœurs.
  Définissez `VITEST_MAX_WORKERS` vous-même pour le changer.

## Règles de base

- [docs/ARCHITECTURE.fr.md](docs/ARCHITECTURE.fr.md) est le seul document normatif. Un
  changement de règle commence là, puis atteint le checker, les templates et les skills dans
  la même pull request. Le test de bout en bout de la CLI (tout générer, puis vérifier) doit
  rester vert : le générateur et le checker ne sont jamais en désaccord.
- Les membres d'une famille de paquets (les quatre ORM, les brokers, les loggers) sont à
  parité : une option, ou une capacité d'un contrat, qu'un membre a, les autres l'ont aussi, ou
  `pipeline/monorepo/families.mjs` dit, membre par membre, pourquoi non. Une option que les
  membres partagent veut aussi dire la même chose chez chacun : les mêmes mots quand elle en
  prend une liste fermée, la même valeur par défaut quand les sources en écrivent une sous forme
  de littéral, ou les tables `wordsApart` et `defaultsApart` d'un port disent, membre par membre,
  pourquoi non. `npm run check:parity`
  échoue sur une asymétrie que personne n'a écrite, et sur une asymétrie écrite qui n'est plus
  vraie. Un comportement d'un adaptateur est prouvé par le contrat de son port dans
  `@ddd-ts-kit/testing`, jamais par une spec d'un seul paquet : une nouvelle option vient avec la
  capacité du contrat qui la prouve, que chaque membre exécute alors.
- Ce que `init` et les presets refusent, et ce que les membres d'une famille de flags (les ORM,
  les conteneurs, les frameworks HTTP, les brokers, les runners...) génèrent différemment, est
  écrit dans `packages/cli/test/support/support-matrix.ts`, chaque ligne `decided` ou `not yet`
  avec sa raison. `support-matrix.spec.ts` essaie chaque flag et chaque paire de flags, et génère
  chaque membre d'une famille avec toutes les capacités activées : un refus, un TODO de plateforme
  ou un paquet du kit qu'aucune ligne n'explique échoue, comme une ligne qui ne tient plus. Une
  ligne `not yet` est un manque qui reste en vue jusqu'à ce qu'une pull request le comble et
  retire la ligne. La même spec génère toutes les sortes de fichiers dans un projet
  multi-tenant sur chaque ORM et lit chaque appel du code généré à une classe ou une fonction du
  kit dont les options prennent un `tenant` (lu dans les sources des paquets) : un appel sans lui
  échoue, sauf si `TENANT_GAPS` dit pourquoi.
- Dans la CLI, un ORM est un membre de `ORM_MEMBERS` (`packages/cli/src/orm`), qui répond à ce
  que les commandes lui demandent : comment ses migrations suivent celles d'un tronc
  (`MigrationHistory`, et le `MigrationTool` d'un ORM qui ordonne des fichiers), où les tables
  d'un contexte sont déclarées et ce que nomme son index de schéma (`TablesDeclaration`,
  `IndexNames`), comment le code généré atteint sa base de données (`DatabaseAccess`). Une
  capacité qu'un membre n'a pas est absente, jamais une fonction qui ne fait rien. Un nouvel ORM
  est un fichier sous `orm/members` et son entrée dans le record, et le compilateur liste ce à
  quoi il doit répondre ; une commande qui a besoin d'autre chose d'un ORM pose une nouvelle
  question au membre, elle ne compare pas le nom de l'ORM.
- Une ligne de ces deux registres rend vert un contrôle qui échouait : c'est donc une décision du
  mainteneur, jamais le plus court chemin vers une CI verte. Sa raison dit ce que fait le membre
  à la place (une raison trop courte, ou une promesse pour plus tard, échoue), la CI d'une pull
  request annote chaque ligne qu'elle ajoute (`pipeline/monorepo/asymmetries.mjs`), et dans
  Claude Code le hook de `.claude/settings.json` demande avant toute modification de ces
  fichiers, quel que soit le mode de permission.
- Ce avec quoi le checker de la CLI et le plugin ESLint jugent tous deux est écrit une fois, dans
  `packages/architecture` : la lecture de la configuration, la place d'un fichier (`locate`), la
  cible d'un import, les alias, le rôle qu'un fichier joue par sa place (un port, un job, un
  fichier de rôle du style déclaré) et les faits d'une règle que les deux implémentent (les tables
  des règles `purity/*`, avec leur description et leur phrase de correction). Il n'importe ni
  ESLint, ni la CLI, ni un compilateur ; une *spec* qui lui est propre tient chaque décision.
  Aucun des deux analyseurs n'en garde une copie.
- Une règle de vérification est un fichier de `packages/cli/src/check/rules/`, nommé d'après son
  id, qui dit tout de la règle : son `id` et sa `description`, sa `severity` par défaut, sa `doc`
  (la raison et les deux exemples que montre `ddd-ts-kit explain`), son `scope` et son `judge`.
  Une règle `file` juge une source à la fois, `judge(file, project)`, et répond des constats ; le
  moteur parcourt les sources. Elle peut demander au projet la config, la place d'un fichier et
  une source qu'elle importe, jamais l'arbre, pour que `check-file` et `check` soient d'accord :
  ce qui a besoin de toutes les sources est son `acrossProject`, ou une règle `project`.
  `standalone: true` dit que la règle juge une source quel que soit le projet autour
  (`check --clean-only`). Une nouvelle règle est listée dans `catalogue/architecture-rules.ts` et
  vient avec une fixture qui passe, une fixture qui échoue et une phrase `fix`.
- Une commande de la CLI est un fichier de `packages/cli/src/commands/` qui dit tout de la
  commande en une déclaration, `defineCommand({ name, positionals, options, usage, takesTheLock,
  run })`, le pendant d'un fichier de règle : son `name`, ses `positionals` tels que l'usage les
  écrit, ses `options` (un interrupteur ou un texte ; un texte dit le mot qui tient lieu de sa
  `value`, ou les `values` parmi lesquelles il se trouve, auxquelles le parseur le tient alors), et
  `run(args, io)`, dont les `args` ne lisent que les options déclarées. Son usage est écrit depuis
  les options ; `usage` n'est écrit à la main que lorsqu'elles ne peuvent pas le dire (des formes
  qui s'excluent, une option obligatoire). La commande prend un mot pour chaque positionnel
  qu'elle nomme, autant qu'on veut dès que l'un d'eux s'écrit avec `...`, et aucun quand elle
  n'en nomme pas : un mot au-delà est refusé avant `run`, dans les mots de `leftOver` quand la
  commande sait ce que l'appelant voulait dire (`init my-app`). `exclusive` liste ses options qui
  s'excluent, groupe par groupe, et deux options d'un groupe sont refusées de la même façon. Ce
  que `run` imprime pour une personne est dit dans le gestionnaire de paquets du projet là où
  c'est écrit, une seule fois (`in-project-words.ts`) : une phrase nomme `npx ddd-ts-kit` et
  `npm run`, jamais le gestionnaire qu'elle aurait lu. `--json` et tout autre `--format` restent
  tels qu'écrits, comme une commande qui dit `printsFiles`, qui imprime le texte d'un fichier ou
  un diff. Une commande qui est un mode d'une autre
  (`check --baseline`, jointe à elle par `withModes`) dit son `mode` : l'option qui le choisit, qui
  ouvre sa ligne d'usage, et `because`, pourquoi elle ne prend aucune option des autres modes, les
  mots du refus de l'une d'elles (`check --baseline does not take --rule: it judges every rule on
  every file.`). Une commande qui lit les fichiers partagés d'un projet et les réécrit dit
  `takesTheLock` et ne prend jamais le verrou elle-même. Une nouvelle commande
  s'ajoute à la liste de `packages/cli/src/commands.ts`, là où la référence la liste, et à l'index de
  `packages/cli/src/command-index/command-index.ts`, avec ce à quoi elle sert en une ligne et
  l'`import()` qui la charge : l'exécutable lit l'index seul pour répondre à `--version`, à `--help`
  et à un nom inconnu, et charge la seule commande que nomme une ligne ; rien de ce qu'importe
  l'entrée ne doit donc importer une commande (un test échoue quand une commande manque à l'index ou
  quand l'entrée en atteint une).
  `<command> --help`, l'usage qui répond à un argument refusé et la référence de
  `docs/guides/commands.md` (`node pipeline/monorepo/commands-guide.mjs`) se lisent dans les
  déclarations. Ce qu'une ligne de l'usage ne peut pas dire va dans une note de
  `packages/cli/src/help/`.
- Avant 1.0, une règle qui prévient un problème est une erreur tout de suite : une nouvelle règle
  prend `error` par défaut (`severity: 'error'` dans le fichier de la règle pour `ddd-ts-kit check`,
  `recommended: 'error'` pour la règle ESLint), et ce qu'une règle juge de plus aussi. Il n'y a
  pas d'avertissement d'abord, ni de version où elle deviendrait une erreur plus tard : une règle
  laissée en avertissement pour adoucir une montée de version est une règle qu'un projet apprend
  à ignorer. Une règle n'est `warn` que lorsque ce qu'elle signale peut être juste et qu'un lecteur
  tranche (`privacy/*`, qui lit des noms, ou `tree/documented-paths`). Son fichier de `changes/`
  est un changement cassant : il dit ce que la règle signale, la correction, et une ligne
  `To move:` avec `ddd-ts-kit check --rule <id>` pour lister les fichiers à reprendre. Une
  disposition ou une forme qu'une version antérieure a écrite est signalée de la même façon, en
  erreur, avec la commande qui la déplace (`ddd-ts-kit context-layout`, `ddd-ts-kit docs`) ; le
  kit ne la lit que pour que cette commande puisse la déplacer.
- Un nouveau template compile tel qu'il est généré et ne porte de marqueurs `TODO(domain)` que
  là où une connaissance du métier est nécessaire.
- Une sorte de `generate` est une déclaration dans `packages/cli/src/generate/kinds/`, listée dans
  `kinds.ts`, sous la forme `defineKind({ name, summary, scope, positionals, options, shared,
  writesInModules, run })` : `options` se déclarent comme une commande déclare les siennes (`TERM`
  quand ses noms sont tenus au glossaire), `shared` dit ce qu'elle écrit hors de son contexte et
  quand. Une sorte qui écrit dans un contexte reçoit `run(scope, request)`, le contexte ouvert et
  les lignes de `--term` apprises ; une sorte du projet ou d'un nouveau contexte (`adr`, `context`)
  reçoit `run(request)`. Ses flags se lisent comme elle les déclare, comme les arguments d'une
  commande : `request.flags.text('permission')` ne compile que pour une sorte qui déclare
  `--permission`, et une fonction d'aide nomme les flags qu'elle lit
  (`Scope<Reading<'permission', 'public'>>`). Un concept du modèle que ses templates disent en
  entier est un `conceptKind` (`entity-kind.ts`), un nom qui n'est pas un concept du modèle (un
  port, un *guard*, un schéma, un traducteur anticorruption) un `labelKind` (`port-kind.ts`) ;
  une sorte qui écrit pour la pile HTTP déclare `needsHttp`, refusée dans un projet qui n'en a pas. Son usage, les flags qu'elle
  refuse, `generate <kind> --help` et `generate --help --json` s'écrivent depuis la déclaration ;
  `shownOptions` n'écrit ses flags à la main que pour des formes qui s'excluent ou un flag qu'elle
  exige.
- Les packages d'exécution gardent les bibliothèques tierces derrière des dépendances pairs
  (peer dependencies) optionnelles et des points d'entrée par sous-chemin.
  `@ddd-ts-kit/kernel` et `@ddd-ts-kit/architecture` n'ont aucune dépendance d'exécution, et la
  CLI en a une, `@ddd-ts-kit/architecture`.
- Les skills restent courtes : elles disent à un agent quoi lancer et quoi décider, et
  renvoient à la référence au lieu de la répéter.
- Une page de documentation dit ce que fait le code aujourd'hui : un exemple compile avec les
  packages actuels, une commande s'exécute telle qu'elle est écrite, et ce qui n'a pas pu être
  vérifié est dit sur la page. [docs/README.fr.md](docs/README.fr.md) en est l'index.
- L'anglais dans le code, les messages de commit, la CLI et le checker. Chaque page de
  documentation a une traduction française à côté d'elle (`X.fr.md`), tenue à jour dans la
  même pull request : voir [docs/translation.fr.md](docs/translation.fr.md) pour les conventions,
  le glossaire, le style des schémas et les exemples de code vérifiés
  (`npm run docs:translations` et `npm run docs:samples`, lancés par la CI).
- Le site de la documentation (`site/`, publié à <https://ddd-ts-kit.github.io/ddd-ts-kit/fr/>)
  est construit à partir de ces mêmes pages, qui restent sa seule source. `npm run site:dev`
  assemble les pages et sert le site sur `http://localhost:4321/ddd-ts-kit/` (relancez-le après
  avoir changé une page) ; `npm run site:build` le construit comme la CI, et échoue sur un lien
  ou une ancre qui ne mène nulle part. Une nouvelle page reçoit sa route dans
  `site/scripts/routes.mjs`. La carte qu'affiche un lien partagé est dessinée dans
  `site/src/assets/social-card.svg` ; `npm run social-card --workspace site` la rend dans
  `site/public/social-card.png`, versionné.
- Ni tiret cadratin ni tiret demi-cadratin, dans aucune langue (`npm run check:dashes`, lancé
  par la CI).
- Des commits conventionnels : `<type>(<scope>): <summary>`.
- Ce qu'une pull request change pour un utilisateur s'écrit dans un fichier à elle,
  `changes/<what-it-does>.md` ([changes/README.md](changes/README.md)), jamais dans
  `CHANGELOG.md` ; une pull request qui change le plugin (skills, agents, hooks) en a un, laisse
  `version` de `plugin/.claude-plugin/plugin.json` tel quel, et passe
  `claude plugin validate . --strict`. Deux pull requests n'écrivent alors jamais la même ligne :
  l'une fusionnée laisse les autres fusionnables telles quelles, leurs vérifications toujours
  valables. Le *job* de contrôles statiques de la CI le tient (`node pipeline/monorepo/changes.mjs --check --base <ref>`).
- Un changement dont la ligne `To move:` nomme une forme que les fichiers d'un projet disent
  exactement ajoute son entrée à `packages/cli/src/doctor/moves/upgrade-moves.ts`, la table que
  lit `ddd-ts-kit doctor --since` : la version qui le portera, la façon dont la ligne commence, ce
  qu'il faut écrire, le motif qui le trouve, et un projet dans chaque sens dans
  `packages/cli/test/upgrade-moves.spec.ts`. Un déplacement pour lequel un motif prendrait une
  autre forme reste dans le seul journal des changements, et rien n'échoue pour un `To move:` sans
  entrée. Quand certaines de ses anciennes formes ont une seule cible certaine, l'entrée porte
  aussi une `rewrite`, que lance `ddd-ts-kit apply-moves` : elle écrit ces formes et rend toute
  autre telle quelle, sans jamais deviner, avec des cas dans chaque sens dans
  `packages/cli/test/apply-moves.spec.ts` (formes réécrites, formes laissées, un commentaire, une
  chaîne et un gabarit intacts) et, dans son projet de test, un fichier réécrit qui compile avec
  les packages construits. La spec trouve la ligne dans `changes/` jusqu'à la release, puis dans la section de la
  version de l'entrée : une release sous un autre numéro que celui deviné corrige l'entrée.

## La suite d'évaluation du plugin

Le plugin est une configuration d'agent : des *skills*, des agents, un *hook*. Un changement de
formulation peut casser sans bruit ce qu'une *skill* promet, et aucun test unitaire ne lit une
*skill*. La suite sous `plugin/evals/` est son test de régression, lancée par
`claude plugin eval` (Claude Code 2.1.269 ou ultérieur) : chaque cas est un *prompt* soumis à
une session sur un projet de référence, et des évaluateurs qui lisent ce que la session a fait.
Le [playbook du cycle de vie AI-native d'Anthropic](https://cdn.prod.website-files.com/6889473510b50328dbb70ae6/6aba736348bdf4f08183f463_AI%20Native%20SDLC%20Playbook_designv2%20(1).pdf)
demande exactement cela de toute configuration qui pilote un agent.

Un cas est un répertoire de `plugin/evals/` :

- `case.yaml` le nomme, dit dans `description` quelle phrase d'une *skill* ou du *hook* il
  protège (les cas récents le font), et nomme son script de préparation, `fixture.sh`, qui charge
  `plugin/evals/lib/scheduling-example.sh` (l'exemple scheduling copié dans l'espace de travail
  vide de l'exécution, le `node_modules` de ce dépôt lié pour que `npx ddd-ts-kit` soit la CLI
  construite, les réglages Biome de la racine écrits dans son propre `biome.json` et ses scripts
  du kit pointés vers cette CLI, pour qu'il formate et régénère comme un projet à part entière, un
  *commit* git) et plante ce dont le cas a besoin : une violation, une *story*,
  un verrou ; les cas des étapes stratégiques chargent à la place
  `plugin/evals/lib/tool-library-drafts.sh` (les ébauches des étapes 1 à 4 d'un petit projet,
  jusqu'où le dit `TOOL_LIBRARY_UP_TO`, sans code ni CLI) ; un cas sur le plan charge
  `plugin/evals/lib/delivered-milestone.sh` après l'exemple (les lignes de M1 marquées faites,
  pour que `plan-waves` sorte en 0 sur l'arbre construit, et la page `slices.md` réduite à son
  titre, qui sinon dit à la session ce que le cas mesure) ;
- `prompt.md` tient le *prompt*, avec `max_turns`, `timeout_seconds` et `allowed_tools` dans
  son en-tête (`Bash`, `Edit` et `Write` sont accordés à l'exécution par `--allow-tools`) ;
- `graders/*.md`, un évaluateur par fichier : les déterministes d'abord (`tool_used` avec un
  `input_match`, `tool_order` pour une commande avant une autre, `regex` sur le dernier message
  ou sur un fichier, `file_exists`, qui ne voit que les fichiers créés par la session), puis un
  juge `llm` pour ce que seule une lecture peut dire. Un cas dont la promesse se lit dans les
  fichiers et les commandes (où s'écrivent les lignes d'une *story*, un plan archivé, la ligne
  `Fate:` d'une décision) n'a pas de juge. Un cas passe quand son score atteint le seuil.

Trois règles tiennent la suite. Chaque régression qu'un utilisateur signale sur une *skill*, un
agent ou le *hook* devient un cas avant d'être corrigée, nommé d'après la promesse qu'il tient.
Chaque exécution a deux bras, avec le plugin et sans lui (la base sans plugin) : un cas que le
bras sans plugin passe aussi ne mesure rien, et il est retiré ou affûté jusqu'à distinguer les
deux. Un cas reste peu coûteux : un *prompt* précis, un nombre de tours borné, l'exemple comme
projet de référence plutôt qu'un projet à générer.
Un changement qui guide un agent est essayé dans de vraies sessions avant d'être gardé, le plugin
d'avant le changement contre celui d'après : l'[ADR-0010](docs/adr/0010-a-change-of-the-plugin-is-trialled-before-it-is-kept.fr.md)
dit comment, et ce que les premiers essais ont gardé, reformulé ou abandonné.

**La suite est désactivée par défaut.** Elle dépense des crédits d'API : chaque cas est une
session complète de Claude Code, lancée dans les deux bras et `--runs` fois (3 par défaut), si
bien que les vingt-cinq cas font 50 sessions avec `--runs 1` et 150 avec le défaut, et qu'une
exécution nocturne en ferait autant chaque nuit. Rien ne tourne sur une *pull
request*, à heure fixe, ni dans `npm test`. Un mainteneur la lance à la main depuis l'onglet
Actions (le *workflow* `agent-evals.yml`, `workflow_dispatch` seulement) une fois le secret
`ANTHROPIC_API_KEY` ajouté au dépôt ; sans le secret, le *job* le dit et se termine au vert.
Cette exécution utilise `--runs 1`, `--threshold 0.8` et un plafond de 10 USD, publie le rapport
comme artefact et écrit les scores dans son résumé ; les déclencheurs `pull_request` et
`schedule` en commentaire dans le fichier montrent comment l'activer, le coût indiqué à côté.

Pour lancer un cas en local, sur vos propres identifiants, la CLI construite (`npm run build`) :

```bash
claude plugin eval plugin --runs 1 --no-publish --max-cost-usd 5 --case describe-not-tree-walk \
  --scaffold --allow-tools Bash Write Edit --trust-plugin --output-dir /tmp/ddd-ts-kit-evals
```

`--scaffold` lance le `fixture.sh` du cas (ne le passez jamais pour une suite que vous n'avez pas
lue), `--max-cost-usd` est un plafond ferme, et `--output-dir` garde les résultats hors de
l'arbre (`plugin/evals/results/`, le défaut, est ignoré par git mais lu par
`npm run check:dashes`). Accorder le *shell* demande le bac à sable de Claude Code, `bubblewrap`
et `socat` sous Linux : sans eux l'exécution est refusée plutôt que lancée sans confinement, et
un cas qui n'accorde aucun outil (`deviation-refused`), ou pas le *shell* (les cas des étapes
stratégiques, `--allow-tools Write Edit Agent`), tourne quand même. Un cas, une fois,
pendant que vous l'écrivez : la suite entière est l'exécution du mainteneur. La forme d'un cas se
vérifie sans rien lancer : `claude plugin eval` n'a pas d'exécution à blanc, donc analysez chaque
`case.yaml`, l'en-tête de chaque `prompt.md` et de chaque évaluateur avec un analyseur YAML, et
comparez avec le modèle qu'écrit `claude plugin eval init --bare <name>`.

## Comment un changement atteint `main`

`main` est protégée : aucun push direct, aucun push forcé, un historique linéaire. Un
changement arrive par une pull request dont le titre est un sujet de commit conventionnel, est
réduit à un seul commit (squash), et fusionne une fois que le job `gate` de la CI, la
vérification du titre et l'analyse CodeQL sont passés et que chaque conversation de revue est
résolue. Le commit du squash se nomme `<titre> (#<numéro>)` et la limite de 140 caractères vaut
pour l'ensemble : la vérification du titre compte le suffixe sur la pull request comme le fait la
file de fusion, ce qui laisse 132 caractères à un titre tant que les pull requests portent quatre
chiffres. Activez la fusion automatique et passez à autre chose :

```bash
gh pr create --fill
gh pr merge --auto --squash
```

Une fois ces vérifications passées, la fusion automatique confie la pull request à la file de
fusion (merge queue) de `main`. La file la réduit en un commit posé sur le tronc et sur les pull
requests entrées avant elle, et relance les mêmes vérifications sur ce commit (l'événement
`merge_group`), sauf les specs unitaires sur Node 22 : une pull request verte seule mais qui casse avec une autre n'atteint jamais
`main`, et personne ne met à jour une branche seulement parce que `main` a avancé. Un échec dans
la file l'en retire, avec le run qui a échoué.

Une revue par IA commente chaque pull request ouverte depuis une branche de ce dépôt, prête pour la
revue (`.github/workflows/pr-review.yml`) : PR-Agent, le relecteur open source de Qodo, sur NVIDIA
Nemotron, avec les règles d'`AGENTS.md` et de `.pr_agent.toml`. C'est un commentaire, jamais une
vérification requise ni une approbation. Qui peut écrire ici en demande davantage dans un
commentaire : `/review` de nouveau, `/improve` pour des suggestions de code (publiées en fils de revue,
qu'il faut alors résoudre avant la fusion), `/ask <question>`. Une pull request venue d'un fork n'a pas
de revue, la clé étant un secret.

Ce que la CI exécute dépend de la pull request (`docs/proposals/generated-project-families.fr.md`).
Ouvrez-la en brouillon tant que la branche n'est pas définitive : un brouillon n'exécute que les
vérifications rapides, et la marquer prête exécute toute la CI. Une pull request qui ne change que des
documents, le site, le texte du plugin ou l'exemple ne génère aucun projet ; une qui touche quoi que
ce soit sous `packages/` ou `pipeline/`, ou la configuration racine, génère un ensemble couvrant de 16 stacks où chaque valeur de chaque drapeau apparaît.
Le tronc génère toutes les stacks, installe sur npm et exécute l'alias sur Node 26 ; la nuit et la
pull request d'une release (titre `chore(release)` ou branche `release/*`) ajoutent pnpm, Node 22 et 24,
les états intermédiaires de la première minute, la porte de couverture sur dix stacks, les paires et
les migrations.

Un changement est vérifié trois fois, et chaque fois prouve quelque chose qui lui est propre :

| Run | Périmètre | Ce que lui seul exécute ou laisse de côté |
|---|---|---|
| La pull request | les paquets que le changement atteint, un ensemble couvrant de stacks | Oxlint, la revue des dépendances, le score de mutation du changement |
| La file de fusion | le même, sur la pull request réduite en un commit posé sur le tronc | ESLint sur tout l'arbre, comme le tronc ; pas de specs unitaires sur Node 22 (`unit-oldest`) |
| Le tronc, après la fusion | tous les paquets, toutes les stacks | les specs unitaires sur Node 22 de nouveau, la couverture envoyée à Codecov |

La file laisse les specs unitaires sur Node 22 aux deux autres runs : elle garde celles sur Node 26 avec leurs
planchers de couverture et tous les autres jobs. Le job `gate` accepte `unit-oldest` sauté dans la file et nulle
part ailleurs. Les specs de bout en bout des stacks générées s'exécutent sur cinq runners, chaque fichier placé
selon les secondes qu'il a prises sur le tronc (`pipeline/monorepo/e2e-shards.mjs`, où s'ajoute un nouveau fichier
de spec) : le plus long est le balayage de la première minute sur deux contextes, seul sur son runner, environ
13 minutes sur le tronc et 10 minutes pour le plus long runner d'une pull request.

Les workflows épinglent chaque action à un commit, avec sa version en commentaire ; Dependabot
propose les mises à jour. Le job Security échoue sur un avis de gravité high ou critical dans une
dépendance de production (`npm run ci:audit`). Un avis sans version corrigée qui ne peut pas atteindre
un projet utilisant le kit est inscrit dans `pipeline/monorepo/audit-exceptions.json` avec sa raison
et une date à un mois au plus : passé cette date, ou dès que l'avis disparaît, le job échoue tant que la
ligne n'est pas retirée ou renouvelée.
L'OpenSSF Scorecard (`.github/workflows/scorecard.yml`) note la tenue de la chaîne
d'approvisionnement du dépôt, à chaque push sur `main` et chaque semaine ; sa note est le badge du
README et ses constats sont des alertes d'analyse de code. Ce n'est jamais une porte : une
vérification qui baisse se reprend dans une pull request à part.
Un projet installe la dernière version de typescript-eslint alors que ce dépôt peut rester sur une plus
ancienne : `.github/workflows/latest-typescript-eslint.yml` lance chaque lundi les specs du préréglage de lint sur la
dernière. Quand il échoue, typescript-eslint propose une règle que personne n'a lue : ajoutez-la à
`REVIEWED_RULES`, ou à `KIT_CONVENTIONS` à `off` avec sa raison. Une vulnérabilité se signale en privé : voir
[SECURITY.fr.md](SECURITY.fr.md). Conduite : [CODE_OF_CONDUCT.fr.md](CODE_OF_CONDUCT.fr.md).

## Publier une version

Les packages de `packages/` sont publiés ensemble, sous une seule version. Une version
corrective ne casse jamais : `--set` en refuse une tant qu'un fichier de `changes/` contient une
ligne `To move:` qui demande à un projet d'agir, et nomme la version mineure à poser à la place
([Versions et stabilité](docs/versioning.fr.md)).

```bash
# dans un checkout propre de origin/main, ses dépendances installées :
npm run release:prepare -- 0.2.0     # la version partout, le lockfile, la construction, le client SDK de l'exemple, les vérifications
git switch -c release/0.2.0
git add -A && git commit -m "chore(release): 0.2.0"
git push -u origin release/0.2.0
gh pr create --title "chore(release): 0.2.0" --body ""
# une fois la pull request fusionnée :
npm run release:check-tag -- 0.2.0   # affiche le commit à étiqueter et les deux commandes ci-dessous, et ne pose aucune étiquette
git tag v0.2.0 <commit> && git push origin v0.2.0
```

`release:prepare` (`pipeline/monorepo/release-branch.mjs`) refuse un arbre qui n'est pas propre,
puis lance, chaque étape annoncée sur une ligne : `node pipeline/monorepo/release-version.mjs --set
0.2.0` (chaque manifeste et les versions qu'écrit la CLI ; une version qu'il refuse arrête la
release avant toute écriture), `npm install --package-lock-only`, `npm run build`, `npm run
sdk:generate --workspace examples/scheduling` (le client de l'exemple annonce la version et il est
écrit par la CLI qui vient d'être construite : le `docs:check` de l'exemple échoue sur un client
resté en arrière), puis les vérifications : une seule version partout (`release-version.mjs
--expect 0.2.0`), les traductions, les tirets et les trois `claude plugin validate ... --strict`,
chacune sautée avec une ligne qui le dit sur une machine sans `claude`. Il s'arrête à la première
étape qui échoue, et avant le commit : il ne committe, ne pousse, n'ouvre et ne publie rien, et
affiche les commandes ci-dessus. `--dry-run` affiche les étapes sans en lancer une.
`release:check-tag` récupère `origin/main`, y trouve le commit dont le sujet commence par
`chore(release): 0.2.0`, le commit de squash de la pull request, vérifie qu'il est un ancêtre de
`origin/main` et que l'arbre à ce commit annonce la version, comme le fait `--expect` du workflow
`Release` sur l'étiquette, et affiche les commandes d'étiquetage avec ce commit : l'étiquette va
sur ce commit de `main`, jamais sur le commit de la branche. Il ne pose aucune étiquette. Pour une
release corrigée sur `main` après son commit, nommez le commit à vérifier : `npm run
release:check-tag -- 0.2.0 <commit>`.

La pull request d'une release (son titre commence par `chore(release)`) fait tourner les projets
générés sur Prisma et TypeORM installés pour de vrai, comme la nuit (`npm run
ci:test:stacks-at-night`) les *stacks* qui font se rencontrer chaque paire de valeurs de
capacité (`npm run ci:test:pairwise`) et la première migration de chaque ORM sur un vrai
PostgreSQL (`npm run ci:test:migrations`) : la CI d'une autre pull request ne fait que typer les
premiers et laisse les secondes à la nuit. L'étiquette
lance le workflow `Release` : il les fait tourner une fois de plus et ne publie rien tant que l'un
d'eux est rouge (posez l'étiquette une fois les jobs `managers`, `pairwise` et `migrations` de la pull request de la release
verts, ou un run de la nuit demandé sur `main`, `gh workflow run ci.yml --ref main` : l'étiquette pointe sur ce code ; si `generated-stacks` échoue quand même, rien n'a atteint
npm : corrigez sur `main`, supprimez l'étiquette, `git push --delete origin v0.2.0 && git tag -d
v0.2.0`, et posez-la sur le commit corrigé avec la même version), puis vérifie que l'étiquette est la version qu'annonce chaque package, construit, vérifie les archives, atteste chaque archive (sa provenance de construction et la nomenclature logicielle de la
release, en CycloneDX, écrite par `pipeline/monorepo/sbom.mjs` depuis le lockfile), publie chaque
package sur le registre npm avec sa provenance et crée la release GitHub, la nomenclature et la provenance signée des archives jointes. Une version qui a une partie de préversion
(`0.2.0-rc.1`) est publiée sous l'étiquette `next`. Une exécution arrêtée à mi-chemin se
relance : ce qui est déjà publié est sauté. Les notes de la release GitHub sont générées à
partir des pull requests fusionnées ; `CHANGELOG.md` à la racine dit en quelques lignes ce qu'une version change pour un utilisateur :
fixer la version y fond les fichiers de `changes/`, dans l'ordre où ils ont atteint `main`, et les
supprime ; le package de la CLI en livre une copie, que les agents lisent dans `node_modules`. Le
*plugin* sort avec les packages, sous leur version : la fixer écrit aussi `version` de
`plugin/.claude-plugin/plugin.json` et la version que décrivent les skills, dans
`plugin/hooks/briefing.mjs`, pour que chaque agent affiche un seul numéro. Le *plugin* se numérotait
à part jusque-là, en avance sur les packages : la première version commune est au-dessus de la
sienne, ce que `--set` tient (il nomme la première version qu'il accepte), et `--expect` du
workflow de release tient le *plugin* à l'étiquette. Un correctif urgent du *plugin* est une
release de correctif du kit, pas une version à lui.

**Aucun secret.** Le workflow publie par la publication de confiance (trusted publishing,
OIDC) : chaque package désigne `release.yml` de ce dépôt, dans son environnement `npm`, comme
son éditeur de confiance, et `npm publish` échange le jeton d'identité du job contre un jeton
qui ne vit que le temps de cette publication. Le job qui publie garde `id-token: write` et
`environment: npm`, n'installe ni ne construit rien (un premier job, sans l'identité, installe,
construit et empaquette, et le job de publication publie ses archives), et a besoin de npm 11.5.1
ou ultérieur, ce qu'il vérifie. Aucun
`NPM_TOKEN` n'est stocké nulle part.

**L'approbation du propriétaire.** Le job de publication s'exécute dans l'environnement `npm`, qui
exige l'approbation du propriétaire du dépôt : un run de `Release` s'arrête avant de publier
jusqu'à ce que le propriétaire l'approuve dans l'onglet Actions, et rien n'atteint npm sans cette
approbation. Seul un administrateur du dépôt crée une étiquette `v*` (un *ruleset* la refuse à
tout autre), si bien qu'une release part d'un administrateur, puis attend le propriétaire.
Les archives qu'un run empaquette sont gardées une semaine : une approbation plus tardive, ou un
run terminé après ce délai, relance tout le workflow. N'approuvez pas un run que vous n'attendiez pas.

**Un nouveau package.** La confiance se déclare package par package, et seulement pour un
package qui existe sur le registre. Avant la première version publiée qui contient un package
ajouté à `packages/`, un mainteneur réserve son nom avec une version d'attente `0.0.0`,
dépréciée, et déclare le workflow comme son éditeur de confiance ; les vraies versions sont
ensuite publiées par le workflow, avec leur provenance :

```bash
mkdir /tmp/reserve && cd /tmp/reserve
npm init -y --scope=@ddd-ts-kit && npm pkg set name=<package> version=0.0.0 license=MIT
npm publish --access public --tag reserved
npm deprecate <package>@0.0.0 "Placeholder that reserves the name: install a released version."
npm trust github <package> --file release.yml --repository ddd-ts-kit/ddd-ts-kit --environment npm --allow-publish
```

Tant que ce n'est pas fait, la publication échoue sur ce seul package, et l'étape de
publication le nomme ; relancer le job en échec après la déclaration le publie et saute les
autres.
