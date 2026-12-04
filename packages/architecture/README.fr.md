[English](README.md) · **Français**
<!-- translation-of: README.md sha256:8ba53debd566ce99 -->

# @ddd-ts-kit/architecture

L'architecture d'un projet ddd-ts-kit sous forme de données et de fonctions pures : ce que dit
`ddd-ts-kit.config.json`, où se trouve un fichier (son contexte, sa couche, son module, un test
ou non), ce qu'un import atteint, et les faits des règles que les deux analyseurs
implémentent. `ddd-ts-kit check` et `@ddd-ts-kit/eslint-plugin` sont deux
analyseurs des mêmes règles : tous deux jugent avec ce *package*, si bien qu'un fichier est au
même endroit pour l'un et pour l'autre, et qu'une configuration veut dire la même chose pour
les deux.

Il ne dépend de rien : ni d'ESLint, ni de la CLI, ni du compilateur TypeScript. Il lit des
chemins, des chaînes et une valeur JSON déjà analysée, jamais le disque.

```
npm i @ddd-ts-kit/architecture
```

Un projet qui installe la CLI ou le plugin ESLint l'a déjà. Installez-le par son nom pour
construire votre propre outil sur le même modèle : un script du pipeline, une règle d'un autre
*linter*, une extension d'éditeur.

## Ce qu'il contient

| Export | Ce à quoi il répond |
|---|---|
| `parseConfig(raw)` | la `Config` avec laquelle les deux analyseurs jugent, à partir du contenu analysé de `ddd-ts-kit.config.json` |
| `locate(config, file)` | la `Location` d'un fichier donné par son chemin depuis la racine du projet : un contexte avec sa couche, le chemin en dessous et son module, le noyau partagé, la plateforme, `main.ts`, ou tout le reste |
| `isTestFile(file, location)` | si un fichier est un test : un `.spec.ts` ou un `.test.ts`, ou tout ce qui se trouve sous le dossier de tests d'un contexte |
| `resolveImport(config, from, specifier)` | la cible (`ImportTarget`) d'un import : un fichier du projet avec son emplacement, un *package*, ou un module de l'environnement d'exécution |
| `aliasRoots(config)`, `toAlias(roots, file, suffix)` | les arborescences dont les fichiers s'importent par un alias, et le spécificateur qui nomme un fichier |
| `specifierSuffix(importExtension)`, `neighbourSuffix(importExtension)` | ce par quoi un import se termine selon `importExtension` |
| `moduleSplit(path, modules)`, `declaredModules(config, context)` | le module du modèle dans lequel se trouve un chemin d'un contexte, parmi ceux que la configuration déclare |
| `isPortFile`, `isJobFile`, `isBackgroundJobFile`, `isValueObjectFile`, `isModelFile`, `isOutsidePlace` | le rôle qu'un fichier joue par sa place : un port, un job, un job d'arrière-plan, un objet-valeur, un fichier du modèle, un dossier où arrive un langage extérieur |
| `DECLARED_ROLES`, `declaredRoleAt(path)` | les fichiers de rôle du style déclaré, chacun avec son suffixe, ses dossiers et le décorateur que porte sa classe |
| `describeTarget(target)` | comment un constat nomme ce qu'un import atteint |
| `isPastFact(words)`, `isPastWord(word)` | si le nom d'un événement se lit comme quelque chose qui s'est produit |
| `parallelNames(standardInterfaces)` | les noms d'une copie maison d'une interface standard du noyau, chacun avec ce qu'il faut utiliser à la place |
| `outerEntry(layer, specifier, allowed)` | ce que contient un point d'entrée d'un *package* autorisé du kit quand il relève d'une couche extérieure à `domain/` ou à `application/` (un adaptateur, le câblage d'un conteneur, des doublures de test, les points d'entrée du noyau pour l'infrastructure, son point d'entrée d'application pour le domaine), ou rien |
| `outerEntries(layer, allowed)` | les mêmes points d'entrée sous forme de liste, ceux des *packages* autorisés que la liste d'autorisations ne nomme pas eux-mêmes : ce avec quoi se configure un outil qui lit un graphe résolu et aucun import, le fichier dependency-cruiser qu'écrit `ddd-ts-kit depcruise-config` |
| `RULE_DESCRIPTIONS` | pour chaque identifiant de règle que tient le plugin ESLint, seul ou avec `ddd-ts-kit check`, la phrase qui énonce la règle, dans les mots de la section 3 de `docs/ARCHITECTURE.md` : ce qu'affichent `ddd-ts-kit rules` et `explain`, et ce que la règle ESLint porte dans son `meta.docs` |
| `PURITY_TABLES` | pour chaque règle `purity/*`, sa phrase de correction et ce qu'elle interdit dans `domain/` et `application/` : membres d'un global, appels, constructions, modules, imports nommés |
| `forbiddenMember`, `forbiddenCall`, `forbiddenConstruction`, `forbiddenNamedImport` | comment un constat nomme un usage qu'une table de pureté interdit, ou rien quand elle l'autorise |

<!-- checked sample -->
```ts
import { isTestFile, locate, parseConfig, resolveImport } from '@ddd-ts-kit/architecture';

const config = parseConfig({
  contexts: { billing: { classification: 'core', upstreams: ['catalog'] }, catalog: { classification: 'supporting' } },
});

const handler = 'src/contexts/billing/application/commands/issue-invoice/issue-invoice.handler.ts';

const location = locate(config, handler);
// { area: 'context', context: 'billing', layer: 'application',
//   inside: ['commands', 'issue-invoice', 'issue-invoice.handler.ts'] }

const isTest = isTestFile(handler, location);
// false

const target = resolveImport(config, handler, '@/contexts/catalog/domain/aggregates/product.aggregate.js');
// { kind: 'file', path: 'src/contexts/catalog/domain/aggregates/product.aggregate.ts',
//   location: { area: 'context', context: 'catalog', layer: 'domain', inside: [...] } }

export const reachesTheDomainOfAnotherContext =
  !isTest &&
  location.area === 'context' &&
  target.kind === 'file' &&
  target.location.area === 'context' &&
  target.location.context !== location.context &&
  target.location.layer === 'domain';
```

## Ce qu'il lit de la configuration

`parseConfig` est tolérant et ne lève jamais d'erreur : un *linter* ne doit pas s'arrêter sur
une configuration qu'un autre outil signale. Une valeur absente ou mal formée est lue comme sa
valeur par défaut, et un répertoire qui sort du projet (absolu, sur un lecteur, au-dessus de la
racine) comme le répertoire par défaut à l'intérieur ; `ddd-ts-kit check` signale l'un et l'autre
sous `config/valid`, avec un numéro de ligne.

Il lit ce que lisent les règles : les quatre répertoires, `importAlias` et `importExtension`,
les contextes avec leurs amonts, leurs répertoires supplémentaires et leurs modules, `rules`, les
*packages* que chaque couche intérieure peut importer, `limits`, `onePerFile`,
`standardInterfaces`, `businessNames`, le fait que `sdk` demande des clients, et de `stack` les
choix dont une règle dépend (`style`, `assembly`, `dependencies`, `refusals`, `schemas`,
`literals`, `values`, `orm`). La CLI lit le reste du fichier pour ses générateurs, par-dessus
cette lecture.

## Où se trouve un fichier

`locate` décide d'après le seul chemin : le fichier n'a pas besoin d'exister, ce qui permet à
une règle de juger la cible d'un import. La description normative de l'arborescence est
[la référence d'architecture](../../docs/ARCHITECTURE.fr.md).

- Un chemin est posix et relatif à la racine du projet ; `toPosix` convertit le chemin de la
  plateforme.
- Sous le répertoire des contextes, le premier dossier est le contexte, le suivant sa couche :
  `domain`, `application`, `infrastructure`, `presentation`, `published-language`, `test`. Tout
  autre dossier est `root`, et `<context>.module.ts` est `module`.
- Dans un contexte divisé en modules, le dossier d'un module déclaré est retiré du chemin :
  `calendars/domain/aggregates/calendar.aggregate.ts` est `domain/aggregates/calendar.aggregate.ts`
  du module `calendars`, comme le sont ses *specs* sous `test/unit/calendars/`. `shared/` contient
  ce qui n'appartient à aucun module, et est retiré de la même façon.
- La liste des codes et le jeu de permissions d'un contexte sont à sa racine (`billing.codes.ts`)
  et sont lus comme ils l'étaient dans leur dossier de rôle.

## Les faits d'une règle

Une règle que les deux analyseurs implémentent dit la même chose dans les deux : son
identifiant, sa description, sa phrase de correction et les données avec lesquelles elle juge
sont déclarés une fois ici, et chaque analyseur n'apporte que sa façon de lire une source (le
*checker* le texte, le plugin l'arbre syntaxique). Les trois règles `purity/*` sont déclarées
ainsi, dans `PURITY_TABLES` ; une *spec* de la CLI fait passer les mêmes sources par les deux
analyseurs et les tient à la même règle, sur la même ligne, dans les mêmes mots.

Les tables que lisent plusieurs règles sont ici aussi : les fichiers de rôle du style déclaré,
les noms des interfaces standard, les participes passés d'un nom d'événement. La description de
chaque règle que tient le plugin est ici elle aussi, dans `RULE_DESCRIPTIONS` : une phrase qui
énonce la règle, quel que soit l'analyseur qui la dit, et une *spec* de la CLI y tient les deux.
Les messages des autres règles sont encore écrits par chaque analyseur, qui juge sa propre part
d'une règle : le plugin le code d'une source, le *checker* le projet.

## Limites

- Le *package* contient le modèle et aucun moteur de règles : un verdict est rendu par
  `ddd-ts-kit check` ou par le plugin ESLint.
- Il est publié avec le kit, sous sa version, et avant la 1.0 ses exports changent avec les
  règles qu'ils servent.
