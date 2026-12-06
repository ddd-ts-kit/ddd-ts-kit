[English](0011-the-conductor-prepares-a-row-before-its-worker-starts.md) · **Français**
<!-- translation-of: 0011-the-conductor-prepares-a-row-before-its-worker-starts.md sha256:f54eca891e99294a -->

# ADR-0011 : le chef d'orchestre prépare une ligne avant que son agent ne démarre

## Décision

Un agent construit la ligne sur laquelle il a reçu sa consigne, dans son propre *worktree*, et
n'écrit rien de partagé. Quand les générateurs d'une ligne (sa cellule `Start with`) écrivent des
fichiers partagés, le chef d'orchestre les lance dans le *worktree* de l'agent avant que l'agent
ne démarre : `npx ddd-ts-kit prepare-row <id> --worktree <chemin>` lance chaque commande
`generate` de la cellule, *commite* le résultat sur la branche de l'agent
(`chore(<contexte>): prepare row #<id>, ...`, sans *trailer* `Slice:`), et refuse un *worktree*
qui n'est pas celui de l'agent de la ligne. La migration de travail revient aussi au chef
d'orchestre : la garde refuse à un agent `db:generate`, les commandes de génération des ORM du kit
et `drizzle-kit generate`.

L'autre option de l'issue #990 était d'élargir ce qu'un agent peut écrire : les fichiers partagés
dans lesquels un générateur inscrit son contexte, et les fichiers de sa migration de travail. Elle
n'a pas été construite.

## Pourquoi

Mesuré sur l'exemple scheduling (une ligne dont les générateurs écrivent `job-settings.ts` et
`relate-system-actors.ts`, l'agent lancé comme `ddd-ts-kit:context-builder` sous la garde, Sonnet,
charge des autres sessions de la machine entre 24 et 50) :

| Exécution | `prepare-row` d'abord | Issue | Refus de la garde | Appels d'outils | USD |
| --- | --- | --- | --- | --- | --- |
| A1 | non | arrêtée : le chef d'orchestre doit lancer le générateur de la tâche | 5 | 15 | 0,76 |
| A2 | non | arrêtée : la tâche nommée comme besoin bloquant sans l'essayer | 0 | 19 | 0,40 |
| A3 | non | la moitié de la ligne *commitée* sans son *trailer* `Slice:` ; la tâche bloquante | 1 | 16 | 0,32 |
| B1 | oui | finie, non *commitée* : une spec a dépassé son délai sous une charge de 50, et passé relancée à 24 | 0 | 23 | 0,43 |
| B2 | oui | faite : la ligne *commitée* avec `Slice:`, `npm run verify` vert | 0 | 19 | 0,36 |

Chaque exécution sans `prepare-row` s'est arrêtée et a renvoyé le chef d'orchestre à la ligne ;
aucune exécution avec lui. `prepare-row` lui-même a pris une quinzaine de secondes, fait un
*commit* de douze fichiers, et répondu « nothing left to generate » relancé.

Élargir ce qu'un agent peut écrire supprimerait aussi l'arrêt, mais les fichiers partagés dans
lesquels un générateur inscrit son contexte sont lus par tous les contextes : plusieurs agents qui les
écrivent en même temps se rencontrent à la fusion, ce que le périmètre d'un agent existe pour
empêcher. Préparer une ligne garde toutes les écritures partagées en un seul endroit, le chef
d'orchestre, et dans un seul *commit* que la fusion voit comme tel.

## Ce que cela coûte

Une commande du chef d'orchestre par ligne dont les générateurs écrivent des fichiers partagés,
lancée avant que l'agent ne démarre, et un *commit* de plus sur la branche de l'agent. Un agent ne
peut plus générer sa migration de travail : il signale le besoin, et le chef d'orchestre la lance
une fois que l'agent a écrit ses colonnes (lancée plus tôt, elle serait vide). Un projet dont la
consigne ou un script faisait lancer `db:generate` à un agent doit confier cette étape au chef
d'orchestre (la ligne `To move:` de la version).

`prepare-row` lance la cellule telle que l'écrit le *skill* `plan-slices` : chaque commande entière
entre accents graves, `generate <kind> <context> ...`. Une cellule écrite autrement est refusée avec
cette forme, et ses générateurs sont lancés à la main.

## Ce qui le renverserait

Des générateurs qui n'écrivent rien de partagé pour une ligne d'un seul contexte (chaque contexte
inscrivant ses propres tâches et relations, lues ensemble au démarrage) : un agent pourrait alors
lancer toute sa cellule lui-même, et `prepare-row` n'aurait plus rien à faire.
