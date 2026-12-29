[English](adopt-an-existing-codebase.md) · **Français**
<!-- translation-of: adopt-an-existing-codebase.md sha256:bb669441a257bd72 -->

# Adopter le kit sur du code existant

**Résumé.** Vous n'avez besoin ni de `ddd-ts-kit init`, ni de l'arborescence du kit, pour faire
contrôler les frontières d'un code que vous avez déjà. Une configuration de quelques lignes nomme
vos modules, une *baseline* met de côté ce qui ne va pas aujourd'hui, et `check` refuse ensuite ce
qui aggrave la situation. Aucun fichier source ne change le premier jour. Cette page suit ce chemin,
puis dit ce qu'il ne vous donne pas encore.

Ne commencez pas par `init` ici : il écrit un projet entier (un serveur HTTP, un pipeline, une
centaine de lignes dans `package.json`) autour d'un code qui a déjà tout cela.

## Le chemin en un coup d'œil

| Étape | Ce que vous écrivez | Ce que vous obtenez |
|---|---|---|
| [1. Regarder](#1-regarder-ce-qui-fuit) | rien | où les frontières fuient |
| [2. Nommer les modules](#2-nommer-vos-modules) | `ddd-ts-kit.config.json` | ce que le kit juge |
| [3. Choisir les règles](#3-commencer-par-les-règles-darchitecture) | un script | les seules erreurs d'architecture |
| [4. Mettre le passé de côté](#4-mettre-le-passé-de-côté) | `ddd-ts-kit-baseline.json` | un contrôle qui passe aujourd'hui |
| [5. Tenir la ligne](#5-tenir-la-ligne) | une étape de votre CI | une nouvelle fuite est refusée |
| [6. Rembourser](#6-rembourser-au-passage) | des corrections, au passage | une *baseline* qui diminue |

Le kit demande Node 22.12 ou plus récent. Les sorties ci-dessous viennent d'une petite boutique à
deux modules, `orders` et `users`, avec ses propres classes de base dans `src/shared` :

```text
src/
  shared/entity.ts
  modules/orders/domain/order.ts
  modules/users/domain/user.ts
```

## 1. Regarder ce qui fuit

```bash
npx ddd-ts-kit@latest survey
```

La commande ne demande aucune configuration et n'écrit rien. Elle dit quels modules et quelles
couches elle a reconnus d'après le nom des dossiers, puis ce qui fuit :

```text
Imports of the model or the storage of another module: 1  (context/published-language-only)
  src/modules/orders/domain/order.ts:2  orders imports the inside of users: src/modules/users/domain/user.ts

Business code that reads the clock: 1  (purity/no-system-clock)
  src/modules/orders/domain/order.ts:5  reads the system clock: new Date() without argument
```

Lisez la partie `Not judged` quand il y en a une : l'absence de constat n'y dit rien de votre code.
[Ce qu'elle signale](../../packages/cli/README.fr.md#survey) donne le détail.

Si vous ne reconnaissez pas votre projet dans les modules qu'elle nomme, arrêtez-vous là et réglez
d'abord ce point : toute la suite en dépend.

## 2. Nommer vos modules

Installez la CLI, à une version exacte : une version plus récente peut apporter de nouvelles règles,
et c'est à vous de choisir quand.

```bash
npm install --save-dev --save-exact ddd-ts-kit
```

Écrivez ensuite `ddd-ts-kit.config.json` à la racine :

```json
{
  "contextsDir": "src/modules",
  "sharedKernelDir": "src/shared",
  "contexts": {
    "orders": { "classification": "core" },
    "users": { "classification": "supporting" }
  }
}
```

- `contextsDir` est le dossier qui contient vos modules, quel que soit son nom. Nommez sous
  `contexts` chacun de ses dossiers : `config/valid` signale celui que vous oubliez.
- `classification` vaut `core`, `supporting` ou `generic`. Si vous ne savez pas encore, écrivez
  `supporting` et revenez-y : [Domaine et sous-domaines](../concepts/domain-and-subdomains.fr.md)
  vous aide à choisir.
- `sharedKernelDir` est le dossier de vos propres classes de base, si vous en avez un.

**Vos classes de base restent.** Rien ne vous demande de passer à `@ddd-ts-kit/kernel`. Sans
`sharedKernelDir`, chaque fichier du domaine qui étend l'une d'elles est une erreur :

```text
src/modules/orders/domain/order.ts:1  error  layer/domain-purity
  The domain imports src/shared/entity.ts.
```

Avec lui, elles sont ce qu'est un noyau partagé : du code que tout domaine peut importer. Laissez
hors de ce dossier un client de base de données ou un utilitaire HTTP, puisque le domaine pourrait
alors l'importer aussi. Nous ne ferions pas non plus étendre celles du noyau du kit par vos
classes : cela attache votre ancien code à une API qui change encore avant la 1.0.

[Configuration](../CONFIG.fr.md) liste les autres clés. Vous n'en avez besoin d'aucune aujourd'hui.

## 3. Commencer par les règles d'architecture

`npx ddd-ts-kit check` seul juge tout, jusqu'aux lignes vides. Sur du code existant, cela noie ce
qui compte : sur [ddd-forum](https://github.com/stemmlerjs/ddd-forum), un projet public d'environ
250 fichiers, la version 0.128.3 signale quelque 2 000 erreurs, dont 51 d'architecture.

Demandez donc les règles qui tiennent les frontières, dans un script de `package.json` :

```json
{
  "scripts": {
    "check:boundaries": "ddd-ts-kit check --rule config/valid --rule layer/domain-purity --rule layer/application-inward --rule layer/presentation-no-infrastructure --rule layer/infrastructure-no-presentation --rule context/published-language-only --rule context/declared-relationship --rule context/no-cycle --rule purity/no-system-clock --rule purity/no-ambient-randomness --rule purity/no-environment"
  }
}
```

```text
$ npm run check:boundaries
src/modules/orders/domain/order.ts:2  error  context/published-language-only
  "orders" imports the internals of "users" (src/modules/users/domain/user.ts).

src/modules/orders/domain/order.ts:5  error  purity/no-system-clock
  new Date() without argument is used in the domain layer.

2 errors, 0 warnings, 0 suppressions in 3 files.
```

`npx ddd-ts-kit explain <rule>` dit pourquoi une règle existe, avec un exemple.

**Vérifiez que vos couches sont vues.** Les règles les connaissent par les noms du kit : `domain/`,
`application/`, `infrastructure/` et `presentation/` dans un module. Avec `useCases/` et `infra/`,
le domaine est encore tenu, mais rien n'est dit d'un cas d'usage qui lit l'horloge ou importe la
base de données. Dans un projet sans modules, dont les couches sont directement sous `src/`, rien
n'est jugé du tout. Zéro erreur ne prouverait alors rien : une fois, exprès, mettez un `new Date()`
dans un fichier de `domain/` et dans un autre de `application/`, et voyez-le refusé.

## 4. Mettre le passé de côté

```text
$ npx ddd-ts-kit check --baseline write
ddd-ts-kit-baseline.json: 13 errors recorded in 6 files.

$ npm run check:boundaries
0 errors, 0 warnings, 0 suppressions in 3 files.
```

La *baseline* compte les erreurs de chaque règle dans chaque fichier. Elle enregistre toutes les
règles, pas seulement celles de votre script, pour que vous puissiez en ajouter une plus tard sans
recommencer. Committez-la avec la configuration.

L'écrire est une décision : vous acceptez ces erreurs pour l'instant. Une personne la prend, pas un
agent de code, et la garde du plugin refuse la commande à un agent.

## 5. Tenir la ligne

Lancez `npm run check:boundaries` dans votre CI, à côté de vos tests. Une nouvelle fuite échoue
désormais :

```text
src/modules/orders/domain/refund.ts:3  error  purity/no-system-clock
  Date.now is used in the domain layer.

1 error, 0 warnings, 0 suppressions in 4 files.
```

Une limite à connaître : la *baseline* retient un nombre par fichier et par règle. Corriger une
lecture d'horloge et en ajouter une autre dans le même fichier passe inaperçu. C'est la revue du
diff du code qui le voit.

## 6. Rembourser au passage

Corrigez une ancienne erreur quand vous avez une autre raison d'ouvrir le fichier. La plupart
demandent l'un de ces trois gestes :

| Erreur | Geste habituel |
|---|---|
| `purity/no-system-clock` | donner la date au domaine en paramètre, lire l'horloge dans le code qui l'appelle |
| `context/published-language-only` | donner à l'autre module un dossier `published-language/` qui contient ce que les autres peuvent lire, un identifiant ou un petit type et jamais une entité, et l'importer depuis la couche application, pas depuis le domaine |
| `context/declared-relationship` | ajouter le module que vous lisez désormais à `contexts.<name>.upstreams`, une fois d'accord avec le sens |

Abaissez ensuite la *baseline* et committez-la avec la correction :

```text
$ npx ddd-ts-kit check --baseline prune
ddd-ts-kit-baseline.json: 12 errors recorded in 6 files.
```

Lancez-la vous-même après une correction : un script qui choisit ses règles avec `--rule` ne vous le
rappelle pas.

Quand deux modules ont besoin l'un de l'autre, lisez
[Un cycle entre deux contextes](cycle-between-contexts.fr.md) avant de les fusionner.

## Aller plus loin, un pas à la fois

- **Une autre règle.** Ajoutez son `--rule` au script. `npx ddd-ts-kit rules` les liste, et la
  *baseline* contient déjà ses anciennes erreurs.
- **Les agents de code.** Le hook du [plugin](coding-agents.fr.md) juge chaque fichier qu'un agent
  écrit avec toutes les règles, pas seulement les vôtres. Commencez avec `DDD_TS_KIT_GUARD=advise`
  dans l'environnement : la garde vous pose alors la question là où elle aurait refusé.

## Ce que ce chemin ne vous donne pas encore

- **Générer dans l'ancien projet.** `npx ddd-ts-kit generate context billing` écrit des fichiers,
  mais ils importent `src/platform/` et des paquets que votre projet n'a pas : ils ne compilent pas,
  et `check` ne le dit pas. Écrivez un nouveau module à la main sur ce chemin, ou commencez celui
  qui doit être généré dans un projet à lui, créé par `init`.
- **Vos propres templates.** Les générateurs n'écrivent que dans le style du kit.
- **Des applications Nest côte à côte et les autres monorepos.** `contextsDir` nomme un seul
  dossier. Donnez à chaque application sa propre configuration, et dites-nous comment cela se
  passe : nous ne l'avons pas essayé sur un vrai projet.

Vous adoptez le kit sur votre code, ou vous êtes bloqué en chemin ? Dites-le-nous dans
[la discussion à ce sujet](https://github.com/ddd-ts-kit/ddd-ts-kit/discussions/928).

## Voir aussi

- [Référence d'architecture](../ARCHITECTURE.fr.md) : ce que demande chaque règle
- [Configuration](../CONFIG.fr.md)
- [Les options de `check`](../../packages/cli/README.fr.md#check)
- [Contexte délimité](../concepts/bounded-context.fr.md)
- [Méthodologie](methodology.fr.md) : le chemin d'un nouveau projet
