[English](README.md) · **Français**
<!-- translation-of: README.md sha256:42e9c69446af5920 -->

# @ddd-ts-kit/eslint-plugin

Des règles ESLint exactes à l'AST pour l'architecture de [docs/ARCHITECTURE.fr.md](../../docs/ARCHITECTURE.fr.md) :
frontières des couches et des contextes, pureté du domaine et de l'application, ordre du code
propre, mise en page et forme des fichiers, formes tactiques du DDD, ports en classes abstraites,
*jobs* planifiés, et déclarations d'un projet de style déclaré. Configuration *flat* uniquement,
ESLint 9 et 10.

Chaque règle lit `ddd-ts-kit.config.json` ([docs/CONFIG.fr.md](../../docs/CONFIG.fr.md)), trouvé en
remontant depuis le fichier analysé, et classe le fichier en contexte et en couche exactement comme
le fait `ddd-ts-kit check`. Elle y lit aussi `stack.style` : voir [Les deux styles](#les-deux-styles).

![ESLint passe un fichier au plugin ; le plugin remonte jusqu'à ddd-ts-kit.config.json, classe le fichier comme le fait ddd-ts-kit check (contexte billing, couche application, pas un fichier de test), exécute chaque règle sur son arbre syntaxique à la sévérité que la config donne à son identifiant, et signale la ligne, le problème, quoi écrire à la place et la règle](https://raw.githubusercontent.com/ddd-ts-kit/ddd-ts-kit/main/docs/assets/diagrams/eslint-plugin-how-a-file-is-judged.fr.svg)

## Installation

```
npm i -D @ddd-ts-kit/eslint-plugin eslint @eslint/js typescript-eslint
```

`@stylistic/eslint-plugin` (5.x) vient avec le plugin comme dépendance : les *presets* s'en
servent pour les règles de mise en page, et rien n'est à installer pour lui.

## Utilisation

```js
import { dddTsKit } from '@ddd-ts-kit/eslint-plugin';

export default dddTsKit({ tsconfigRootDir: import.meta.dirname });
```

`dddTsKit(options)` renvoie un tableau de configuration *flat* complet :

| Couche de la config | Contenu |
|---|---|
| `ddd-ts-kit/ignores` | ce qui n'est jamais analysé : voir `ignores` plus bas |
| `@eslint/js` recommended | la base d'ESLint |
| typescript-eslint `strictTypeChecked` et `stylisticTypeChecked` | avec `projectService` (`ddd-ts-kit/type-information`), et sans vérification de types sur les fichiers JavaScript (`ddd-ts-kit/javascript`) ; `strict` et `stylistic` quand `typeChecked` vaut `false` |
| `ddd-ts-kit/clean-code` | les règles standard qui appuient la section 6 de la référence de l'architecture (plus bas) |
| `ddd-ts-kit/architecture` | chaque règle de ce plugin, à la sévérité de `rules.<id>` dans `ddd-ts-kit.config.json`, sinon à sa sévérité par défaut, les deux règles de mise en page de `@stylistic/eslint-plugin` à la sévérité de `rules."clean/blank-lines"` et `curly` à la sévérité de `rules."clean/braces"` (par défaut `error`) |
| `ddd-ts-kit/scripts` | `curly` sur les fichiers `.js`, `.mjs` et `.cjs`, à la sévérité de `rules."clean/braces"` : une branche se lit de la même façon dans un script |
| `ddd-ts-kit/inner-layers` | `no-param-reassign` avec `props` dans `domain/` et `application/` : pas d'argument de sortie |
| `ddd-ts-kit/aggregates` | `prefer-readonly` désactivée dans les agrégats et les entités, dont l'état est remplacé par des méthodes d'intention |
| `ddd-ts-kit/tests` | un ensemble plus léger sur `*.spec.ts`, `*.test.ts`, le répertoire `test/` de chaque contexte et le `test/` racine : `any` et `!` en avertissement, les règles `no-unsafe-*` désactivées, assertions de type permises |

| Option | Par défaut | Signification |
|---|---|---|
| `tsconfigRootDir` | le répertoire de travail | répertoire du tsconfig et de `ddd-ts-kit.config.json` |
| `typeChecked` | `true` | ajoute les règles qui lisent les types ; `false` est plus rapide et n'a besoin d'aucun tsconfig |
| `allowDefaultProject` | `['*.config.ts', '*.config.mts']` | fichiers hors du tsconfig tout de même analysés avec les types |
| `ignores` | aucun | ajoutés à `dist`, `coverage`, `node_modules`, `reports`, `*.d.ts`, et `clients/*/src` quand `ddd-ts-kit.config.json` a `"sdk"` (les clients que génère la CLI) |

Une version mineure de typescript-eslint peut ajouter une règle à son ensemble `strict` ou `stylistic`.
`dddTsKit()` la laisse de côté jusqu'à ce qu'une version du kit l'ait examinée : mettre à jour
typescript-eslint seul n'ajoute donc jamais de règle à votre projet. Pour en prendre une plus tôt,
nommez-la dans un bloc à vous. Les options d'une règle déjà reprise restent celles de la version installée.

Les blocs s'appliquent dans cet ordre, et un bloc ultérieur l'emporte pour les fichiers qu'il
couvre. Un bloc à vous se place après l'utilitaire :

```js
import { dddTsKit } from '@ddd-ts-kit/eslint-plugin';

export default [
  ...dddTsKit({ tsconfigRootDir: import.meta.dirname, ignores: ['src/generated/**'] }),
  // une règle que le kit n'active pas : purity/no-environment ne refuse console que dans domain/ et application/
  { files: ['src/**/*.ts'], rules: { 'no-console': 'error' } },
];
```

Pour composer une config à la main, le plugin est l'export par défaut, avec deux *presets* qui ne
contiennent que ses propres règles, les trois règles typescript-eslint auxquelles elles délèguent,
les deux règles de mise en page de `@stylistic/eslint-plugin` et `curly`, sans information de
type :

```js
import dddTsKit from '@ddd-ts-kit/eslint-plugin';

export default [...dddTsKit.configs.recommended]; // ou configs.strict : chaque règle à error
```

Les ensembles de règles standard de l'utilitaire sont exportés sous `standardRules` (`escapeHatch`,
`cleanCode`, `typedCleanCode`, `kitConventions`, `layout`, `braces`). `standardRules.braces`
contient `curly` pour [`clean/braces`](docs/rules/clean-braces.fr.md) ; `standardRules.layout`
contient les deux règles `@stylistic/*` de [`clean/blank-lines`](docs/rules/clean-blank-lines.fr.md)
à `error` ; une config composée à la main enregistre le plugin sous `@stylistic` à côté d'elles :

```js
import stylistic from '@stylistic/eslint-plugin';
import dddTsKit, { standardRules } from '@ddd-ts-kit/eslint-plugin';

export default [{ files: ['**/*.ts'], plugins: { 'ddd-ts-kit': dddTsKit, '@stylistic': stylistic }, rules: standardRules.layout }];
```

### Changer une sévérité

La sévérité d'une règle du kit s'écrit une seule fois, dans `ddd-ts-kit.config.json`, où les deux
outils la lisent :

```json
{
  "rules": {
    "clean/function-size": "error",
    "test/no-mocks": "off"
  }
}
```

```js
// au lieu de : une sévérité dans eslint.config.mjs, que `ddd-ts-kit check` ne voit jamais
export default [...dddTsKit(), { rules: { 'ddd-ts-kit/test-no-mocks': 'off' } }];
```

`"off"` dans la config fait taire la règle même là où une config ESLint l'active. Relever une
sévérité est libre ; en abaisser une sous sa valeur par défaut (`off`, ou `warn` pour une règle à
`error`) est une dérogation, et `ddd-ts-kit check` demande son enregistrement de décision : voir
[Dérogations](../../docs/CONFIG.fr.md#dérogations).

Une sévérité pour certains fichiers seulement s'écrit de la même façon, avec les fichiers qu'elle
vise : `"clean/stepdown": { "severity": "off", "files": ["src/contexts/ledger/infrastructure/legacy/**"] }`.
Le préréglage lui donne un bloc à elle après `ddd-ts-kit/architecture`, nommé
`ddd-ts-kit/rules/<id>`, dont les `files` sont ces motifs : tous les autres fichiers gardent la
sévérité du projet, dans ESLint comme dans `ddd-ts-kit check`.

## Un rapport, et quoi écrire à la place

Chaque message dit ce qui ne va pas, quoi écrire à la place, et la règle. Un gestionnaire
(handler) qui lit l'horloge système, dans
`src/contexts/billing/application/commands/issue-invoice/issue-invoice.handler.ts` :

```ts
// au lieu de
import type { IdGenerator } from '@ddd-ts-kit/kernel/application';
import { Invoice } from '@/contexts/billing/domain/aggregates/invoice.aggregate.js';
import type { InvoiceRepository } from '@/contexts/billing/domain/repositories/invoice.repository.js';
import type { IssueInvoice } from '@/contexts/billing/application/commands/issue-invoice/issue-invoice.command.js';

export class IssueInvoiceHandler {
  constructor(
    private readonly invoices: InvoiceRepository,
    private readonly ids: IdGenerator,
  ) {}

  async execute(command: IssueInvoice): Promise<string> {
    const id = this.ids.next();

    await this.invoices.save(Invoice.issue(id, command.customerId, new Date()));

    return id;
  }
}
```

est signalé, par `npx eslint src` :

```
src/contexts/billing/application/commands/issue-invoice/issue-invoice.handler.ts
  16:68  error  new Date() without argument is used in the application layer. Receive the instant as a parameter in the domain, and take it from the Clock port (`this.clock.now()`) in a handler, so that a test fixes time with FixedClock  ddd-ts-kit/purity-no-system-clock
```

La correction que nomme le message : le port `Clock`, qu'une *spec* fige avec `FixedClock`.

<!-- checked sample -->
```ts
import { AuthorizedCommand, Clock, IdGenerator, type Actor } from '@ddd-ts-kit/kernel/application';

// la commande, l'agrégat et son port de repository, dans leurs propres fichiers
declare class IssueInvoice extends AuthorizedCommand<string> {
  readonly customerId: string;
  constructor(actor: Actor, customerId: string);
}
declare class Invoice {
  static issue(id: string, customerId: string, issuedAt: Date): Invoice;
}
declare abstract class InvoiceRepository {
  abstract save(invoice: Invoice): Promise<void>;
}

// écrivez : l'instant vient d'un port
export class IssueInvoiceHandler {
  constructor(
    private readonly invoices: InvoiceRepository,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  async execute(command: IssueInvoice): Promise<string> {
    const id = this.ids.next();

    await this.invoices.save(Invoice.issue(id, command.customerId, this.clock.now()));

    return id;
  }
}
```

Quand le code a raison et que la règle a tort, la dérogation est enregistrée, pas cachée : voir le
commentaire de désactivation dans [Réglages](#réglages).

## Règles

Les identifiants sont ceux de [docs/ARCHITECTURE.fr.md](../../docs/ARCHITECTURE.fr.md) ; le nom
ESLint remplace la barre oblique par un tiret (une exception : `clean-function-ceiling`, la partie
de `clean/function-size` qui est une erreur quelle que soit la limite configurée). `strict` met
chaque règle à `error`. Ce que tient une règle est la phrase qu'impriment `ddd-ts-kit rules` et
`ddd-ts-kit explain` et que la règle porte dans son `meta.docs`, traduite ici : la référence
énonce la règle en entier, et la page de la règle ce que le plugin en lit. « corrigeable
automatiquement » marque une règle que corrige `eslint --fix`.

| Identifiant | Nom ESLint | Tient | Par défaut | Implémentation |
|---|---|---|---|---|
| [`layer/domain-purity`](docs/rules/layer-domain-purity.fr.md) | `ddd-ts-kit/layer-domain-purity` | `domain/` n'importe que son propre `domain/`, le noyau partagé et les *packages* autorisés du kernel, jamais leurs entrées destinées à une couche externe : aucun framework, aucun ORM, aucune bibliothèque de validation, aucun module intégré de Node. | `error` | maison |
| [`layer/application-inward`](docs/rules/layer-application-inward.fr.md) | `ddd-ts-kit/layer-application-inward` | `application/` importe `domain/`, `application/`, les langages publiés et les *packages* autorisés du kernel, jamais leurs entrées destinées à une couche externe : ni `infrastructure/`, ni `presentation/`, ni framework, ni pilote (driver). Un *job* d'arrière-plan (`application/background/*.background-job.ts`) importe aussi `@ddd-ts-kit/validation` et la bibliothèque de validation de la stack, pour le schéma de sa charge utile. | `error` | maison |
| [`layer/presentation-no-infrastructure`](docs/rules/layer-presentation-no-infrastructure.fr.md) | `ddd-ts-kit/layer-presentation-no-infrastructure` | `presentation/` importe `application/` (et les types du domaine pour la traduction), jamais `infrastructure/`. | `error` | maison |
| [`layer/infrastructure-no-presentation`](docs/rules/layer-infrastructure-no-presentation.fr.md) | `ddd-ts-kit/layer-infrastructure-no-presentation` | `infrastructure/` implémente des ports de `application/` et de `domain/`, et n'importe jamais `presentation/`. | `error` | maison |
| [`context/published-language-only`](docs/rules/context-published-language-only.fr.md) | `ddd-ts-kit/context-published-language-only` | Un fichier n'importe d'un autre contexte que par le `published-language/` de ce contexte. | `error` | maison |
| [`context/declared-relationship`](docs/rules/context-declared-relationship.fr.md) | `ddd-ts-kit/context-declared-relationship` | Importer le langage publié d'un autre contexte exige que la relation soit déclarée dans la config. | `error` | maison |
| [`context/published-language-is-a-contract`](docs/rules/context-published-language-is-a-contract.fr.md) | `ddd-ts-kit/context-published-language-is-a-contract` | `published-language/` n'importe que le kernel, l'utilitaire de déclaration d'événement avec la bibliothèque de schémas du projet, et d'autres langages publiés. | `error` | maison |
| [`language/declared-vocabulary`](docs/rules/language-declared-vocabulary.fr.md) | `ddd-ts-kit/language-declared-vocabulary` | Sous `"stack.literals": "named"`, une valeur d'un vocabulaire fermé que déclare le projet (un objet `as const` avec le type union de son nom, un ensemble de permissions de `definePermissions`) est lue à travers lui, jamais réécrite sous forme de littéral de chaîne hors de sa déclaration, clé entre guillemets comprise : le vocabulaire d'un contexte dans ce contexte, celui de la plateforme dans la plateforme et les groupes de routes des contextes, un identifiant de permission et un vocabulaire du noyau partagé partout ; les tests, les langages publiés, le schéma des relations et les noms de stockage de la persistance (une colonne, une table, un schéma) ne sont pas jugés, ni, hors de `domain/`, un mot dont le type dit qu'il appartient à un autre langage (une clé d'un objet typé `Record<T, ..>`, une valeur d'un objet typé `Record<.., T>`, un littéral écrit `satisfies T`, `T` étant un type d'un langage publié, d'un *package* ou de `infrastructure/anti-corruption/` ou `infrastructure/external/`) et les types d'un enregistrement extérieur qui y sont déclarés ; un objet est lu quand chaque entrée est une clé et un littéral de chaîne. | `error` | maison |
| [`naming/business-name`](docs/rules/naming-business-name.fr.md) | `ddd-ts-kit/naming-business-name` | Une variable, un paramètre, une propriété, un nom déstructuré ou une variable de boucle de `domain/` et `application/` (et du noyau partagé) porte le nom du concept qu'il tient, jamais un mot générique comme `target`, `data` ou `item`. | `error` | maison, corrigeable automatiquement |
| [`purity/no-system-clock`](docs/rules/purity-no-system-clock.fr.md) | `ddd-ts-kit/purity-no-system-clock` | Aucun `new Date()` sans argument, `Date.now()`, `Date()` ni `performance.now()` dans `domain/` ou `application/` : le temps vient du port `Clock`. | `error` | maison |
| [`purity/no-ambient-randomness`](docs/rules/purity-no-ambient-randomness.fr.md) | `ddd-ts-kit/purity-no-ambient-randomness` | Aucun `Math.random`, `crypto.randomUUID` ni bibliothèque d'identifiants dans `domain/` ou `application/` : les identifiants viennent du port `IdGenerator`. | `error` | maison |
| [`purity/no-environment`](docs/rules/purity-no-environment.fr.md) | `ddd-ts-kit/purity-no-environment` | Aucun `process.env`, aucun `console`, aucun accès au système de fichiers ni au réseau dans `domain/` ou `application/`. | `error` | maison |
| [`clean/stepdown`](docs/rules/clean-stepdown.fr.md) | `ddd-ts-kit/clean-stepdown` | Un fichier se lit de haut en bas : les fabriques statiques, les membres publics, puis les protégés et les privés, et une fonction au-dessus des fonctions qu'elle appelle. | `error` | maison |
| [`clean/function-size`](docs/rules/clean-function-size.fr.md) | `ddd-ts-kit/clean-function-size` | Une fonction a au plus 3 paramètres et 30 lignes (configurable sous `limits`, jamais au-delà de 100) ; une fonction plus longue fait plus d'une chose. Aucune fonction ne dépasse 100 lignes de code : ce plafond est une erreur quelle que soit la sévérité de la règle. | `warn` | maison |
| [`clean/function-size`](docs/rules/clean-function-ceiling.fr.md) (plafond) | `ddd-ts-kit/clean-function-ceiling` | Aucune fonction ne dépasse 100 lignes de code, quelle que soit la limite configurée : ni une suite de tests, ni un fichier de module. | `error` | maison |
| [`clean/no-flag-argument`](docs/rules/clean-no-flag-argument.fr.md) | `ddd-ts-kit/clean-no-flag-argument` | Aucun paramètre booléen sur une méthode publique du domaine ou d'un cas d'usage : deux intentions sont deux méthodes. | `warn` | maison |
| [`clean/no-commented-out-code`](docs/rules/clean-no-commented-out-code.fr.md) | `ddd-ts-kit/clean-no-commented-out-code` | Pas de code en commentaire. Le gestionnaire de versions s'en souvient. | `error` | maison |
| [`clean/no-noise-comment`](docs/rules/clean-no-noise-comment.fr.md) | `ddd-ts-kit/clean-no-noise-comment` | Aucun commentaire qui redit le code, aucune bannière, aucun journal des modifications, aucun commentaire d'accolade fermante, aucun `@param` sans description. | `warn` | maison |
| [`clean/no-escape-hatch`](docs/rules/clean-no-escape-hatch.fr.md) | `ddd-ts-kit/clean-no-escape-hatch` | Aucun `any`, aucune assertion de non-nullité, aucune assertion de type hors des *mappers* et de l'infrastructure, aucun `@ts-ignore`, aucun `@ts-expect-error` sans raison, aucun `eslint-disable` sans raison. | `error` | maison, plus 3 règles standard (plus bas) |
| [`clean/no-hash-private`](docs/rules/clean-no-hash-private.fr.md) | `ddd-ts-kit/clean-no-hash-private` | Un membre de classe est `private`, jamais `#name` : une seule façon de dire privé, celle que le compilateur vérifie et que lisent les outils du kit. | `error` | maison, corrigeable automatiquement |
| [`clean/one-export-per-file`](docs/rules/clean-one-export-per-file.fr.md) | `ddd-ts-kit/clean-one-export-per-file` | Un fichier source exporte une classe, une interface ou une fonction, avec les types de sa propre signature, et porte son nom en kebab-case ; un fichier d'entrée ne fait que réexporter. | `error` | maison |
| [`clean/file-size`](docs/rules/clean-file-size.fr.md) | `ddd-ts-kit/clean-file-size` | Un fichier a au plus 350 lignes, tests compris, sous la racine des sources, `test/` (les *specs* de bout en bout) et `scripts/` : au-delà, il tient plus d'une responsabilité. | `error` | maison |
| [`clean/no-magic-number`](docs/rules/clean-no-magic-number.fr.md) | `ddd-ts-kit/clean-no-magic-number` | Sous `"stack.literals": "named"`, aucun littéral numérique dans `domain/` et `application/` hormis 0, 1, -1, un index et un type : une durée, une limite ou un taux est nommé là où il est décidé, une constante du module, un `static readonly` ou un objet-valeur. | `error` | maison |
| [`clean/blank-lines`](docs/rules/clean-blank-lines.fr.md) | deux règles `@stylistic/*` (`standardRules.layout`) | une ligne vide avant chaque `return` et entre les blocs logiques, autour d'une méthode ; corrigeable automatiquement | `error` | standard |
| [`clean/braces`](docs/rules/clean-braces.fr.md) | `curly` (`standardRules.braces`) | chaque `if`, `else`, `for`, `while` et `do` a des accolades ; corrigeable automatiquement | `error` | standard |
| [`clean/formatted`](docs/rules/clean-formatted.fr.md) | aucun : Biome (`npm run format:check`) | chaque fichier est mis en forme par le formateur, à une largeur de ligne de 120 | aucune | formateur |
| [`domain/aggregate-encapsulation`](docs/rules/domain-aggregate-encapsulation.fr.md) | `ddd-ts-kit/domain-aggregate-encapsulation` | Un agrégat ou une entité a un constructeur privé ou protégé, aucune propriété publique modifiable et aucun mutateur (setter). | `error` | maison |
| [`domain/value-object-immutability`](docs/rules/domain-value-object-immutability.fr.md) | `ddd-ts-kit/domain-value-object-immutability` | Un objet-valeur n'a que des propriétés en lecture seule et ne s'affecte jamais rien hors de son constructeur. | `error` | maison |
| [`domain/value-object-class`](docs/rules/domain-value-object-class.fr.md) | `ddd-ts-kit/domain-value-object-class` | Sous `"stack.values": "classes"`, un objet-valeur est une classe : un fichier de `domain/value-objects/` (ou un `*.vo.ts` du noyau partagé) exporte une seule classe qui étend `ValueObject`, au constructeur privé ou protégé, avec des fabriques statiques, sans fonction ni objet littéral ; aucune fonction exportée de `domain/` ou du noyau partagé ne répond un enregistrement de données (ni décomposition, ni rien de ce qu'un appel du modèle a construit). | `error` | maison |
| [`domain/no-generic-error`](docs/rules/domain-no-generic-error.fr.md) | `ddd-ts-kit/domain-no-generic-error` | `domain/` et `application/` ne font jamais `throw new Error(...)`, ni d'une autre erreur du langage, directement ou à travers une `const` : un échec métier est une sous-classe de `DomainError`. | `error` | maison |
| [`errors/through-factory`](docs/rules/errors-through-factory.fr.md) | `ddd-ts-kit/errors-through-factory` | Sous `"stack.refusals": "factories"` ou `"named"`, une erreur du domaine se construit par une fabrique statique de sa classe : aucun `new` d'une classe de `domain/errors/` hors de cette classe, ni d'une classe qui étend `DomainRefusal`. | `error` | maison |
| [`errors/constructor-not-public`](docs/rules/errors-constructor-not-public.fr.md) | `ddd-ts-kit/errors-constructor-not-public` | Sous `"stack.refusals": "factories"` ou `"named"`, le constructeur d'une classe d'erreur de `domain/errors/` n'est pas public : la classe étend `ConceptError` ou `DomainRefusal` et n'en déclare aucun, ou le déclare privé ou protégé. | `error` | maison |
| [`errors/factory-name`](docs/rules/errors-factory-name.fr.md) | `ddd-ts-kit/errors-factory-name` | Sous `"stack.refusals": "factories"`, une fabrique statique d'une classe d'erreur porte le nom du refus, dans les mots du métier, et son code est ce nom en casse constante, seul ou avec le nom du concept. Sous `"named"`, la classe porte le nom du refus, jamais `...Error`, et une fabrique celui de ce sur quoi porte le refus : `for`, `with`, `because`, `on` ou `at`, puis une majuscule, sans chiffre. | `error` | maison |
| [`application/handler-shape`](docs/rules/application-handler-shape.fr.md) | `ddd-ts-kit/application-handler-shape` | Un fichier `*.handler.ts` exporte une seule classe, avec une seule méthode publique, `execute`. | `error` | maison |
| [`presentation/controller-shape`](docs/rules/presentation-controller-shape.fr.md) | `ddd-ts-kit/presentation-controller-shape` | Un fichier `*.controller.ts` dont la classe porte `@Controller` de `@ddd-ts-kit/http` exporte cette seule classe, avec une seule méthode publique, `handle` : une classe par route. | `error` | maison |
| [`presentation/controller-delegates`](docs/rules/presentation-controller-delegates.fr.md) | `ddd-ts-kit/presentation-controller-delegates` | Un contrôleur ne décide rien : son constructeur prend le bus de sa méthode (`CommandBus` pour POST, PUT, PATCH et DELETE, `QueryBus` pour GET et HEAD), un *mapper* de requête HTTP et un sérialiseur, et rien d'autre. | `error` | maison |
| [`presentation/guard-at-the-edge`](docs/rules/presentation-guard-at-the-edge.fr.md) | `ddd-ts-kit/presentation-guard-at-the-edge` | Une garde contrôle l'appelant à la frontière : un fichier `*.guard.ts` n'importe rien de `domain/` ni de `infrastructure/`, aucun *repository*, aucune unité de travail et aucun bus de commandes. | `error` | maison |
| [`presentation/shared-cache-varies`](docs/rules/presentation-shared-cache-varies.fr.md) | `ddd-ts-kit/presentation-shared-cache-varies` | Une route, un contrôleur ou un groupe de routes qui connaît son appelant (derrière une garde autre que `Public`, ou nommant des schémas de sécurité) et déclare une politique de cache `public` nomme dans `vary` les en-têtes de requête dont sa réponse dépend : un cache partagé ne remet jamais la réponse d'un appelant au suivant. | `error` | maison |
| [`application/command-query-separation`](docs/rules/application-command-query-separation.fr.md) | `ddd-ts-kit/application-command-query-separation` | Un gestionnaire de requête n'enregistre, ne supprime ni ne publie jamais rien. | `warn` | maison |
| [`domain-events/dispatched-on-save`](docs/rules/domain-events-dispatched-on-save.fr.md) | `ddd-ts-kit/domain-events-dispatched-on-save` | Les événements de domaine partent avec l'enregistrement : aucun `takeRecordedEvents()` dans `application/` ou `infrastructure/`, aucun `DomainEventDispatcher` dans une commande, une requête ou un adaptateur de *repository*. | `error` | maison |
| [`domain-events/transactional-before-commit`](docs/rules/domain-events-transactional-before-commit.fr.md) | `ddd-ts-kit/domain-events-transactional-before-commit` | Un gestionnaire d'événement de domaine qui s'exécute avant le commit n'a que des effets que le rollback défait : il dépend du domaine de son contexte, de ports de persistance et de ports du kernel autres que `Cache`, `CachePurger`, `Lock`, `RateLimiter`, `JobScheduler` et `EventBus` ; un gestionnaire after-commit ne dépend jamais d'`IntegrationEventPublisher`. | `error` | maison |
| [`event-sourcing/state-in-apply`](docs/rules/event-sourcing-state-in-apply.fr.md) | `ddd-ts-kit/event-sourcing-state-in-apply` | Un agrégat en *event sourcing* ne change son état que dans ses méthodes d'application (`apply<Fact>`, et `restore` pour un *snapshot*), et une méthode d'application n'enregistre aucun événement. | `error` | maison |
| [`event-sourcing/past-tense`](docs/rules/event-sourcing-past-tense.fr.md) | `ddd-ts-kit/event-sourcing-past-tense` | Les événements qu'un agrégat en *event sourcing* importe de `domain/events/` sont nommés au passé : un mot du fait, le nom après l'agrégat, est un participe passé qui ne se lit pas comme une commande en tête. | `error` | maison |
| [`event-sourcing/store-behind-repository`](docs/rules/event-sourcing-store-behind-repository.fr.md) | `ddd-ts-kit/event-sourcing-store-behind-repository` | `domain/` et `application/` ne nomment jamais l'*event store*, ses *snapshots*, ses points de reprise, son sérialiseur ni ses abonnements : un agrégat en *event sourcing* se charge et s'enregistre par son port de *repository*. | `error` | maison |
| [`event-sourcing/projection-never-appends`](docs/rules/event-sourcing-projection-never-appends.fr.md) | `ddd-ts-kit/event-sourcing-projection-never-appends` | Une projection n'ajoute jamais rien à un flux : elle ne nomme aucun *event store*, et une projection alimentée par l'*event store* ne nomme aucun *repository* de `domain/repositories/` non plus. | `error` | maison |
| [`event-sourcing/upcaster-required`](docs/rules/event-sourcing-upcaster-required.fr.md) | `ddd-ts-kit/event-sourcing-upcaster-required` | Un événement stocké nomme le type de ses données dans `encode` et le déclare, avec chaque type nommé qu'il atteint, dans son fichier de codec ; une version au-dessus de 1 a un *upcaster* depuis chaque version inférieure ; et la forme d'une version enregistrée dans `stored-events.lock.json` ne change jamais. | `error` | maison |
| [`test/no-mocks`](docs/rules/test-no-mocks.fr.md) | `ddd-ts-kit/test-no-mocks` | Aucun `vi.mock`, `jest.mock`, `vi.fn`, `jest.fn`, `vi.spyOn`, `jest.spyOn` ni bibliothèque de *mocks* dans les tests d'un contexte : utiliser le *fake* du port. | `warn` | maison |
| [`test/no-only-no-skip`](docs/rules/test-no-only-no-skip.fr.md) | `ddd-ts-kit/test-no-only-no-skip` | Aucun `.only` ni `.skip` sur un test ou un groupe, aucun `fit`, `xit` ni `xdescribe`, aucun `.skipIf` ni `.runIf` sur une constante : chaque test s'exécute, ou s'exécute partout où sa condition tient ; un comportement pas encore prouvé est un `it.todo`. | `error` | maison |
| [`test/title-states-a-rule`](docs/rules/test-title-states-a-rule.fr.md) | `ddd-ts-kit/test-title-states-a-rule` | Le titre d'un test énonce la règle qu'il prouve : en minuscules, ce que fait le sujet, après les *rows* et le critère qu'il cite ; jamais `should`, `test`, `works`, ni le nom d'une méthode ou d'une classe. Un `describe` nomme l'unité. | `error` | maison |
| [`test/no-logic`](docs/rules/test-no-logic.fr.md) | `ddd-ts-kit/test-no-logic` | Un test ne contient ni `if`, ni `switch`, ni ternaire, ni boucle, ni `try` : il prépare, agit et vérifie ; un cas par ligne est un `it.each`, une décision appartient à un *builder*, un *fake* ou un *helper*. | `error` | maison |
| [`test/assertion-present`](docs/rules/test-assertion-present.fr.md) | `ddd-ts-kit/test-assertion-present` | Chaque test vérifie quelque chose : un `expect`, un *helper* `expect...` ou `assert...`, ou le résultat d'un scénario (`thenEvents`, `thenError`) ; un test sans corps s'écrit `it.todo`. | `error` | maison |
| [`test/refusal-by-code`](docs/rules/test-refusal-by-code.fr.md) | `ddd-ts-kit/test-refusal-by-code` | Un refus du modèle ou de l'application se vérifie par son code et ses faits (`thenError`, `expectRefusal`, `rejects.toMatchObject({ code })`, `expectProblem`), jamais par `toThrow` avec un message, une classe ou rien ; les *specs* des adaptateurs et de la plateforme ne sont pas jugées. | `error` | maison |
| [`test/no-snapshot`](docs/rules/test-no-snapshot.fr.md) | `ddd-ts-kit/test-no-snapshot` | Aucun *matcher* de *snapshot* dans un test : un *snapshot* enregistre ce que le code a produit, quoi que ce soit, et se renouvelle d'une option ; un test vérifie les champs dont la règle dépend. | `error` | maison |
| [`events/name-format`](docs/rules/events-name-format.fr.md) | `ddd-ts-kit/events-name-format` | Les noms des événements de domaine et d'intégration suivent `<context>.<aggregate>.<fact-in-past-tense>`, en kebab-case. | `error` | maison |
| [`events/outbox-required`](docs/rules/events-outbox-required.fr.md) | `ddd-ts-kit/events-outbox-required` | Avec une base de données, les événements d'intégration sont publiés par l'outbox transactionnelle, jamais directement vers un *broker* ou un bus depuis un gestionnaire. | `error` | maison |
| [`events/consumer-idempotent`](docs/rules/events-consumer-idempotent.fr.md) | `ddd-ts-kit/events-consumer-idempotent` | Chaque gestionnaire d'événement d'intégration est enregistré ou déclaré avec un nom de consommateur stable, unique dans le projet, et un store d'événements traités. | `error` | maison |
| [`context/extractable`](docs/rules/context-extractable.fr.md) | `ddd-ts-kit/context-extractable` | Un contexte peut tourner seul : son module et ses classes déclarées ne câblent rien d'un autre contexte, il ne lit aucune table d'un autre contexte, ne partage ni *repository* ni port avec un autre et n'exporte aucun état modifiable. | `error` | maison |
| [`authz/declared`](docs/rules/authz-declared.fr.md) | `ddd-ts-kit/authz-declared` | Chaque commande, chaque requête et chaque route déclare la permission qu'elle exige, ou se déclare publique : rien n'est accessible par défaut. | `error` | maison |
| [`authz/in-application`](docs/rules/authz-in-application.fr.md) | `ddd-ts-kit/authz-in-application` | La permission se décide dans la couche application par le port `Authorizer` : aucun test de rôle ou de propriété dans `presentation/`, aucune autorisation dans `infrastructure/`, aucune connaissance des droits de l'utilisateur qui agit dans `domain/`. | `error` | maison |
| [`authz/actor-explicit`](docs/rules/authz-actor-explicit.fr.md) | `ddd-ts-kit/authz-actor-explicit` | Les cas d'usage reçoivent l'acteur dans la commande ou la requête : `domain/` et `application/` ne lisent jamais l'`ExecutionScope` ni l'`ActorContext` ambiants. | `error` | maison |
| [`authz/fields-by-schema`](docs/rules/authz-fields-by-schema.fr.md) | `ddd-ts-kit/authz-fields-by-schema` | Une requête ne façonne jamais sa réponse selon les rôles de l'acteur : un champ réservé à certains appelants est marqué sur le schéma de réponse (`withFieldAccess` de `@ddd-ts-kit/http`), pas retiré à la main sous `application/queries/`. | `error` | maison |
| [`aspects/outside-in`](docs/rules/aspects-outside-in.fr.md) | `ddd-ts-kit/aspects-outside-in` | La forme décorateur d'un aspect n'est importée que par un adaptateur dans `infrastructure/` ou par la plateforme ; partout ailleurs, un aspect s'applique à la racine de composition. | `error` | maison |
| [`tracing/platform-only`](docs/rules/tracing-platform-only.fr.md) | `ddd-ts-kit/tracing-platform-only` | Le traçage se câble une fois : `@ddd-ts-kit/tracing` et `@opentelemetry/*` ne sont importés que par le répertoire de la plateforme, `main.ts` et `apps/`. | `error` | maison |
| [`standard/no-parallel-interface`](docs/rules/standard-no-parallel-interface.fr.md) | `ddd-ts-kit/standard-no-parallel-interface` | Aucune copie maison d'une interface standard du kernel (`ILogger`, `UserContext`, `PaginatedResult`, `AuditLog` et semblables) : utiliser celle du kernel et l'étendre par fusion de déclarations. | `warn` | maison |
| [`governance/recorded-deviation`](docs/rules/governance-recorded-deviation.fr.md) | `ddd-ts-kit/governance-recorded-deviation` | Une désactivation, une sévérité abaissée, un seuil de couverture abaissé sous la référence, un répertoire supplémentaire, un contexte déclaré plan de contrôle des *tenants* ou un *package* autorisé supplémentaire porte une raison et renvoie à un enregistrement de décision dans `docs/adr/`. | `error` | maison |
| [`declarations/role-declared`](docs/rules/declarations-role-declared.fr.md) | `ddd-ts-kit/declarations-role-declared` | Dans le style déclaré, un fichier de rôle exporte une classe portant le décorateur de son rôle, avec ses noms écrits comme des littéraux de chaîne (un gestionnaire d'événement de domaine n'en écrit aucun : il est attaché sous le nom que déclare la classe de son événement), et `domain/` ne déclare rien. | `error` | maison |
| [`declarations/constructor-injection`](docs/rules/declarations-constructor-injection.fr.md) | `ddd-ts-kit/declarations-constructor-injection` | Dans le style déclaré, une classe dont le décorateur ne liste aucune dépendance les énonce dans son constructeur : chaque paramètre est typé par une seule classe, sans `?`, valeur par défaut, paramètre rest ni déstructuration, et un constructeur hérité est un constructeur que le projet peut lire. Sous `"stack.dependencies": "signature"`, un décorateur ne porte aucune liste. | `error` | maison, corrigeable automatiquement |
| [`ports/abstract-class`](docs/rules/ports-abstract-class.fr.md) | `ddd-ts-kit/ports-abstract-class` | Un port est une classe abstraite aux seuls membres abstraits : ni constructeur, ni corps, ni initialiseur, ni membre privé ou protégé ; un fichier de port déclare une seule classe abstraite et aucune interface. | `error` | maison |
| [`ports/implements-never-extends`](docs/rules/ports-implements-never-extends.fr.md) | `ddd-ts-kit/ports-implements-never-extends` | Un adaptateur implémente son port et ne l'étend jamais : une classe déclarée avec `@Repository`, `@Gateway` ou `@Adapter`, une classe liée par `toClass`, et toute classe de `infrastructure/`. | `error` | maison |
| [`ports/no-token-constant`](docs/rules/ports-no-token-constant.fr.md) | `ddd-ts-kit/ports-no-token-constant` | Une dépendance est nommée par la classe de son port : aucun `token(..)`, aucun jeton symbole ou chaîne, aucune constante `UPPER_SNAKE` dans une liste de dépendances, aucun fichier `*.ports.ts` ou `tokens.ts`. | `error` | maison |
| [`ports/no-concrete-dependency`](docs/rules/ports-no-concrete-dependency.fr.md) | `ddd-ts-kit/ports-no-concrete-dependency` | Une dépendance est nommée par son port, jamais par la classe qui en implémente un : rien d'importé de `infrastructure/` ou de `test/fakes/` dans une liste de dépendances, ni comme type d'un paramètre de constructeur d'une classe déclarée. | `error` | maison |
| [`ports/value-import`](docs/rules/ports-value-import.fr.md) | `ddd-ts-kit/ports-value-import` | Un port nommé dans une liste de dépendances ou donné à `bind` est importé comme une valeur, jamais avec `import type` : la classe est le jeton d'injection, et un import de type l'efface. | `error` | maison, corrigeable automatiquement |
| [`scheduling/job-triggers-use-case`](docs/rules/scheduling-job-triggers-use-case.fr.md) | `ddd-ts-kit/scheduling-job-triggers-use-case` | Un *job* vit dans `application/scheduling/*.job.ts`, implémente `ScheduledJob` et ne fait qu'envoyer des commandes : aucun *repository* parmi ses dépendances, aucun import d'agrégats, d'entités, de services du domaine ni de `infrastructure/`. | `error` | maison |
| [`scheduling/job-name`](docs/rules/scheduling-job-name.fr.md) | `ddd-ts-kit/scheduling-job-name` | Un *job* se nomme `<context>.<job-name>` par un littéral de chaîne en kebab-case minuscule, le contexte étant le sien ; son `systemActor` porte le même nom ; le nom est unique dans le projet. | `error` | maison |
| [`lifecycle/status-through-machine`](docs/rules/lifecycle-status-through-machine.fr.md) | `ddd-ts-kit/lifecycle-status-through-machine` | Le statut d'un agrégat qui a une machine à états ne change qu'à travers elle : un agrégat qui écrit un statut importe `domain/state-machines/<aggregate>.state-machine.ts` et l'écrit depuis `machine.next(..)` ou `machine.start(..)`, ou copie un statut déjà lu. | `error` | maison |
| [`process/sends-commands-only`](docs/rules/process-sends-commands-only.fr.md) | `ddd-ts-kit/process-sends-commands-only` | Un gestionnaire de processus de `application/processes/*.process.ts` ne change le monde que par les commandes qu'il décide : il n'importe aucun agrégat, entité, *repository*, service du domaine, port ni infrastructure, de son contexte ou d'un autre. | `error` | maison |
| [`schema/presentation-only`](docs/rules/schema-presentation-only.fr.md) | `ddd-ts-kit/schema-presentation-only` | Sous `"stack.schemas": "shared"`, un schéma du contrat HTTP vit dans `presentation/` : de son contexte, ou du noyau partagé quand plusieurs contextes répondent avec lui. Le noyau partagé ne déclare aucun schéma ailleurs, et aucun domaine, application, infrastructure ni langage publié n'importe un schéma de son `presentation/`. | `error` | maison |
| [`imports/alias-only`](docs/rules/imports-alias-only.fr.md) | `ddd-ts-kit/imports-alias-only` | Un fichier du projet est importé par son alias (`@/...`), jamais par un chemin relatif, même répertoire compris ; le chemin d'un alias ne contient aucun segment `.` ou `..`. Vaut sous la racine des sources, `test/` et `scripts/` ; les fichiers placés directement sous `test/support/`, qu'un lanceur de tests charge avant qu'aucun alias n'existe, s'importent l'un l'autre par `./<nom>`, terminé par `.ts` sous `js`. | `error` | maison, corrigeable automatiquement |
| [`imports/extension`](docs/rules/imports-extension.fr.md) | `ddd-ts-kit/imports-extension` | Un import d'un fichier du projet se termine comme le dit `"importExtension"` : sans extension sous `none`, avec `.js` sous `js`. Vaut sous la racine des sources, `test/` et `scripts/`. | `error` | maison, corrigeable automatiquement |

Les identifiants `domain/*` et `application/*` sont ajoutés par ce plugin : la forme d'une classe
exige un arbre syntaxique, si bien que le *checker* de la CLI n'a pas d'équivalent. Les
identifiants `domain-events/*` n'en font pas partie : les deux outils les tiennent, et de
`domain-events/transactional-before-commit`, le *checker* seul tient ce qu'un fichier ne montre
pas (où vivent les adaptateurs d'un port de `application/ports/`, la phase dans laquelle un
fichier de module du style explicite enregistre un gestionnaire).

### Les deux styles

`stack.style` dans `ddd-ts-kit.config.json` dit comment sont écrits les contextes du projet :
`explicit`, chaque liaison est écrite dans `<context>.module.ts` ; `declared`, chaque classe dit
ce qu'elle est avec un décorateur de `@ddd-ts-kit/kernel/declarations` et il n'y a pas de fichier
de module. Une config qui ne le dit pas est `explicit`. Les règles ci-dessous lisent davantage
dans un projet de style déclaré ; `layer/domain-purity` refuse `@ddd-ts-kit/kernel/declarations`
dans `domain/` dans les deux styles.

| Règle | Ajouté dans un projet de style déclaré |
|---|---|
| `authz/declared` | une classe exportée d'un fichier `*.command.ts` ou `*.query.ts` porte `@Requires(...)` ou `@Public()` |
| `authz/in-application` | `Requires`, `Public` et `Policy` ne sont pas importés dans `presentation/` ni dans `infrastructure/`, ni les ports `Access` et `PolicyAccess` dans `infrastructure/` |
| `layer/application-inward` | `@ddd-ts-kit/kernel/declarations` est permis quoi que dise `applicationAllowedPackages` |
| `events/consumer-idempotent` | `@IntegrationEventHandler` écrit son `consumer` comme une chaîne littérale non vide |
| `context/extractable` | un fichier de rôle n'importe rien d'un fichier de port d'un autre contexte |
| `declarations/role-declared` | la règle entière |

Une chose vaut dans les deux styles : une classe de message portant `@Requires` ou `@Public` est
déclarée, si bien qu'un module qui l'enregistre sans `.requires(...)` ni `.public()` n'est pas
signalé.

Un décorateur est lu dans l'arbre syntaxique et compte quand son nom est importé de
`@ddd-ts-kit/kernel/declarations` dans le fichier, y compris sous un alias
(`{ Repository as Repo }`) ou un espace de noms (`declarations.Repository`). Deux vérifications
regardent une classe d'un autre fichier (le message qu'enregistre un module, la classe donnée à
`toClass`) : l'import est résolu comme tout autre, le
fichier est lu sur le disque et analysé sans types, et rien n'est conclu quand cela échoue.
`stack.assembly` (`barrel` ou `discovery`) est lu avec le style ; aucune règle de ce plugin n'en
dépend, puisque le barrel est un fait du projet que tient `ddd-ts-kit check`
(`declarations/barrel-current`).

### Des règles standard plutôt que des règles maison

Là où une règle standard couvre entièrement une partie de la référence de l'architecture, les
*presets* l'activent et ce plugin ne la réimplémente pas.

| Référence de l'architecture | Règle standard | Activée par |
|---|---|---|
| `clean/no-escape-hatch` : `any` explicite | `@typescript-eslint/no-explicit-any` | `recommended`, `strict`, `dddTsKit()` |
| `clean/no-escape-hatch` : assertion non nulle | `@typescript-eslint/no-non-null-assertion` | `recommended`, `strict`, `dddTsKit()` |
| `clean/no-escape-hatch` : `@ts-ignore`, `@ts-nocheck`, `@ts-expect-error` sans description | `@typescript-eslint/ban-ts-comment` | `recommended`, `strict`, `dddTsKit()` |
| section 6, commande ou requête et promesses | `@typescript-eslint/no-floating-promises`, `no-misused-promises` | `dddTsKit()` avec les types |
| section 6, erreurs spécifiques, décisions exhaustives | `@typescript-eslint/switch-exhaustiveness-check`, `no-unnecessary-condition` | `dddTsKit()` avec les types |
| section 6, immutabilité | `@typescript-eslint/prefer-readonly` | `dddTsKit()` avec les types |
| section 6, types | `@typescript-eslint/consistent-type-imports` | `dddTsKit()` |
| section 6, petites fonctions | `complexity` (10, warn), `max-depth` (3, warn), `no-else-return` | `dddTsKit()` |
| section 6, pas d'argument de sortie | `no-param-reassign` (`props` dans `domain/` et `application/`) | `dddTsKit()` |
| section 6, pas de surprise | `eqeqeq` | `dddTsKit()` |
| section 6, mise en page (`clean/blank-lines`) | `@stylistic/padding-line-between-statements`, `lines-between-class-members` | `recommended`, `strict`, `dddTsKit()` |
| section 6, mise en page (`clean/braces`) | `curly` (`all`) | `recommended`, `strict`, `dddTsKit()` |

`max-params`, `max-lines-per-function` et `max-lines` ne sont volontairement pas activées :
`clean-function-size` exempte les constructeurs et les fichiers de module et lit `limits` dans la
config, `clean-file-size` exempte les fichiers générés, ce que les règles standard ne savent pas
faire, et les deux signaleraient la même chose deux fois. La mise en page est le cas inverse :
`clean/blank-lines` est entièrement tenue par `@stylistic/eslint-plugin` et `clean/braces` par
`curly`, et ce plugin n'écrit aucune règle pour elles. L'emplacement d'un *token* (indentation,
guillemets, retours à la ligne, marge intérieure d'un bloc) n'est pas du tout vérifié par le
linter : c'est le formateur du projet, Biome, qui en décide (`clean/formatted`), et aucune règle
`@stylistic` qui le contredirait n'est activée.

### Là où le kit et typescript-eslint strict divergent

`dddTsKit()` change douze règles strictes, chacune pour une raison énoncée, pour que du code
fraîchement généré ne soit pas signalé parce qu'il suit les conventions du kit :

| Règle | Réglage | Raison |
|---|---|---|
| `require-await` | désactivée | un port est asynchrone par contrat ; un adaptateur en mémoire n'a rien à attendre |
| `no-unnecessary-type-arguments` | désactivée | le type d'identifiant d'un agrégat fait partie de sa déclaration |
| `consistent-type-definitions` | désactivée | les props sont des alias de type, les états et les options des interfaces |
| `no-empty-object-type` | interfaces permises | `interface SessionExtensions {}` reste ouverte à la fusion de déclarations |
| `no-extraneous-class` | classes vides et classes décorées permises | un service du domaine ou un *fake* commence vide ; une classe qui porte un décorateur est une déclaration, quel que soit son corps |
| `no-unused-vars` | `args: 'none'` | un adaptateur implémente toute la signature de son port |
| `dot-notation` | signatures d'index permises | `process.env['PORT']` |
| `no-confusing-void-expression`, `restrict-template-expressions`, `restrict-plus-operands` | forme abrégée des fonctions fléchées, nombres et booléens permis | ce ne sont pas des bogues de coercition |
| `no-unsafe-class-instance-assignment` | désactivée, là où le typescript-eslint installé la possède (8.73 et suivants) | un port est une classe abstraite que ses adaptateurs implémentent, et un *payload*, une réponse ou une ligne de modèle de lecture est une classe construite depuis un littéral : ni l'un ni l'autre n'est construit par le constructeur de sa classe, et la règle n'a aucune option. Ce qu'elle attraperait, un objet simple là où `instanceof` ou les métadonnées d'un décorateur sont attendus, n'est plus signalé |
| `no-unnecessary-type-annotations` | désactivée, là où le typescript-eslint installé la possède (8.78 et suivants) | `const body: unknown = await response.json()` dit que rien n'a encore vérifié la valeur ; selon les typages installés, `json()` rend `unknown` ou `any`, et sans l'annotation le `any` se propage |

## Réglages

`settings['ddd-ts-kit']` remplace ce qui est lu sur le disque, pour les tests et les éditeurs :

| Clé | Signification |
|---|---|
| `config` | le contenu de `ddd-ts-kit.config.json`, sous forme d'objet |
| `rootDir` | la racine du projet, quand `config` est donné (par défaut : le répertoire de travail) |
| `filename` | chemin posix relatif à la racine, utilisé à la place du vrai nom de fichier |

```ts
ruleTester.run('layer-domain-purity', rule, {
  valid: [],
  invalid: [
    {
      code: "import { z } from 'zod';",
      settings: { 'ddd-ts-kit': { config: {}, filename: 'src/contexts/billing/domain/aggregates/invoice.aggregate.ts' } },
      errors: [{ messageId: 'package' }],
    },
  ],
});
```

Le fichier de config est lu une fois par répertoire et par processus : redémarrez le serveur
ESLint de l'éditeur après avoir modifié `ddd-ts-kit.config.json`.

Deux choses fonctionnent comme avec le *checker* de la CLI : `rules.<id>: "off"` dans la config
fait taire la règle même quand la config ESLint l'active, et
`// ddd-ts-kit-disable-next-line <id> -- <reason>` fait taire une ligne pour les deux outils. Elle
nomme plusieurs règles séparées par des virgules (`<id>, <id> -- <reason>`), et des directives
l'une au-dessus de l'autre couvrent toutes la ligne qui suit la dernière. Une
désactivation sans raison ne fait rien taire, et `governance/recorded-deviation` demande que la
raison renvoie à un enregistrement de décision (`ADR-<number>`) :

```ts
// au lieu de : une raison qui ne renvoie à aucune décision
// ddd-ts-kit-disable-next-line clean/no-flag-argument -- gardé pour l'instant
cancel(force: boolean): void {
```

```
12:3  error  `ddd-ts-kit-disable-next-line clean/no-flag-argument` on line 12 silences a rule without pointing to a decision. Fix the diagnostic; if the deviation is deliberate, record it with `ddd-ts-kit generate adr` (reason, scope, condition for removing it) and end the comment with `-- ADR-<number>: <reason>`  ddd-ts-kit/governance-recorded-deviation
```

```ts
// écrivez : l'enregistrement de décision dit pourquoi, pour quelle portée et jusqu'à quand
// ddd-ts-kit-disable-next-line clean/no-flag-argument -- ADR-0007: l'ancien import envoie un indicateur jusqu'en 2027
cancel(force: boolean): void {
```

L'identifiant est celui de la référence de l'architecture (`clean/no-flag-argument`), pas le nom
ESLint, et `npx ddd-ts-kit generate adr` écrit l'enregistrement. Les commentaires `eslint-disable`
sont tenus de la même façon, par `clean/no-escape-hatch` et `governance/recorded-deviation`.

## Avec `ddd-ts-kit check`

Deux outils, un seul jeu d'identifiants, aucun recouvrement d'autorité. Un troisième,
dependency-cruiser, ne lit pas la config : il s'exécute sur un fichier qui en est généré, avec ses
propres noms de règle.

![Le plugin et ddd-ts-kit check lisent ddd-ts-kit.config.json à l'exécution et en partagent les identifiants de règle, les sévérités et les commentaires de désactivation : le plugin juge un fichier source à la fois sur son arbre syntaxique et a raison quand il diverge du checker ; le checker juge ce qui dépasse un fichier, l'arborescence, les noms, les glossaires, la config et le barrel ; dependency-cruiser ne s'exécute que sur le .dependency-cruiser.cjs que depcruise-config --write génère à partir de la config et juge le graphe des imports résolu avec ses propres noms de règle, toujours en sévérité error, sans tenir compte des commentaires de désactivation](https://raw.githubusercontent.com/ddd-ts-kit/ddd-ts-kit/main/docs/assets/diagrams/eslint-plugin-two-tools.fr.svg)

| Préoccupation | Autorité | Pourquoi |
|---|---|---|
| imports et frontières (`layer/*`, `context/published-language-only`, `context/declared-relationship`, `context/published-language-is-a-contract`), `purity/*`, `clean/*`, `test/no-mocks`, les six règles sur la forme d'un test (`test/no-only-no-skip`, `test/title-states-a-rule`, `test/no-logic`, `test/assertion-present`, `test/refusal-by-code`, `test/no-snapshot`), `events/name-format`, `domain/*`, `application/*`, le côté code de `events/outbox-required`, `events/consumer-idempotent`, `context/extractable`, `authz/*`, `aspects/outside-in`, `tracing/platform-only`, `domain-events/dispatched-on-save`, `domain-events/transactional-before-commit` sur une classe déclarée, `event-sourcing/*` (sauf le verrou de `event-sourcing/upcaster-required`), `standard/no-parallel-interface`, `declarations/role-declared`, `ports/*`, `scheduling/*` (sauf l'unicité des noms de *jobs*), `language/declared-vocabulary`, `errors/through-factory`, `errors/constructor-not-public`, `errors/factory-name`, `presentation/*`, `lifecycle/*`, `process/*`, `schema/presentation-only`, `imports/alias-only`, `imports/extension` et `governance/recorded-deviation` | ce plugin | il lit l'arbre syntaxique : aucun faux positif dû à une chaîne ou à un commentaire, le masquage de variables et les fonctions fléchées sont compris |
| l'arborescence (`tree/closed`, `tree/context-doc`), les noms et les fichiers (`naming/*` hormis le côté code de `naming/business-name`, que ce plugin lit sur l'arbre syntaxique et corrige, `test/spec-required`, `test/builder-required`), le langage (`language/glossary-term`, `language/no-technical-name`), les codes d'erreur (`errors/code-unique`, `errors/known-code`), `imports/alias-declared`, `schema/no-duplicate-shape`, la config (`config/*`, `context/no-cycle`), `events/defined-in-published-language`, `composition/only-in-module`, `declarations/barrel-current`, `aspects/timeout-covers-delegate`, l'unicité des noms de consommateurs et de *jobs*, une seule classe déclarée par fichier de rôle, de `domain-events/transactional-before-commit` les adaptateurs d'un port de `application/ports/` et la phase d'un gestionnaire du style explicite, le côté config des identifiants ci-dessus (`stack.events`, sévérités abaissées, existence d'un enregistrement de décision) | `ddd-ts-kit check` | ils jugent le projet, le glossaire et des fichiers qui ne sont pas des sources ; ESLint juge une source à la fois |
| le vrai graphe des dépendances (barrels, cycles, orphelins, dépendances de développement dans le code de production) | dependency-cruiser, configuré par le `.dependency-cruiser.cjs` que `ddd-ts-kit depcruise-config --write` génère à partir de la config | il résout les modules au lieu de classer des chemins |

La CLI continue d'approcher les règles de niveau code par des expressions régulières, sans
analyseur syntaxique : c'est la garde qui s'exécute dans un *hook* de l'éditeur après chaque
écriture. Quand les deux signalent le même identifiant, corrigez le code une fois ; quand ils
divergent, ce plugin a raison et c'est le *checker* qu'il faut corriger. Tous deux lisent la
configuration, la place d'un fichier et la cible d'un import dans
[`@ddd-ts-kit/architecture`](../architecture/README.fr.md), si bien qu'ils ne divergent jamais
sur l'endroit où se trouve un fichier.

## TypeScript 7

typescript-eslint a besoin de l'API JavaScript du compilateur, que le TypeScript 7 natif ne
fournit pas (`typescript-eslint` 8.71 exige `typescript <6.1`). Gardez les deux :

```json
{
  "devDependencies": {
    "typescript": "~6.0.3",
    "@typescript/native": "npm:typescript@~7.0.2"
  },
  "scripts": {
    "typecheck": "node node_modules/@typescript/native/bin/tsc -p tsconfig.json --noEmit",
    "lint": "eslint ."
  }
}
```

`typescript` 6 sert les outils qui lisent les sources par l'API du compilateur (ESLint,
dependency-cruiser) ; le 7 natif compile et vérifie les types. Appelez le compilateur natif par
son chemin : les deux *packages* déclarent un binaire `tsc` et `npx tsc` choisit l'un d'eux.

## Développement

```
node node_modules/@typescript/native/bin/tsc -b packages/eslint-plugin
npx vitest run packages/eslint-plugin
```

Les règles sont testées avec `@typescript-eslint/rule-tester` branché sur Vitest
(`test/support/rule-tester.ts`). Une règle vient avec des cas valides et invalides, un message qui
dit quoi faire à la place, une page dans `docs/rules/` et une ligne dans le tableau de
[Règles](#règles) de la page anglaise, où `test/plugin.spec.ts` tient sa sévérité par défaut, sa
description mot pour mot (les passages en code sont ceux du tableau) et `fixable`. Le *package*
est tenu par ses propres règles à travers le `eslint.config.mjs` racine : un export par fichier,
des fichiers nommés d'après leur export, les règles de mise en page.
