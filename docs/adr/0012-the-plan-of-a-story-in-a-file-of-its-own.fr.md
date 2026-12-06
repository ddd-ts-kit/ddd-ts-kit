[English](0012-the-plan-of-a-story-in-a-file-of-its-own.md) · **Français**
<!-- translation-of: 0012-the-plan-of-a-story-in-a-file-of-its-own.md sha256:1977e0e2068dcce2 -->

# ADR-0012 : le plan d'une story dans un fichier à lui, archivé quand la story se clôt

## Décision

- Les lignes d'une story ou d'un jalon sont dans `docs/architecture/slices/<code>.md` (`US5.md` pour les lignes `US5.*`), avec les huit colonnes du tableau et les lignes de règle sous lui, comme `docs/architecture/slices.md` les tenait. Une nouvelle story y écrit ses lignes.
- Chaque commande qui lit le plan lit `slices.md`, quand un projet l'a encore, et chaque fichier de `slices/` comme un seul plan, par un seul module, le dossier `packages/cli/src/progress/plan-files/` : `status`, `plan-waves`, `worker-scope` et le *briefing*, `story`, `story-check`, `stories`, `cited`, `acceptance`, `generate acceptance`, `verify-slice`, `verify-merge` et `merge-trunk`. Une traduction (`US5.fr.md`) n'est pas lue. Un identifiant que deux lignes portent à travers les fichiers est refusé comme il l'était dans un seul fichier.
- L'archive se demande : `story-check <code>` ne fait que lire, et `story-check <code> --archive`, une fois que la story peut être close, déplace son plan dans `docs/architecture/slices/archive/<code>.md` : son fichier et ses traductions avec `git mv`, ou ses lignes et ses lignes de règle sorties de `slices.md`. Le déplacement reste dans l'arbre de travail, pour le commit qui clôt la story, et la sortie le dit. La *skill* `story` passe `--archive` à la clôture, le chef d'orchestre de `parallel-work` quand il marque une story faite ; le relecteur, la porte de qualité et les *hooks* appellent la forme qui ne fait que lire, et la garde lit `--archive` comme une écriture.
- L'archive n'est lue que là où un identifiant doit se résoudre : une dépendance sur une ligne archivée est une dépendance faite (`status`, `plan-waves`, `worker-scope`), un identifiant archivé ne peut pas être repris (`status`, `plan-waves`), et `cited --rows`, `story`, `acceptance` et `story-check` trouvent les lignes d'une story close. `status --archived` les liste. `verify-merge` lit chaque fichier du plan, l'archive avec eux, comme un seul plan : une ligne déplacée dans l'archive est la même ligne.
- Un projet dont le plan tient en un fichier est lu comme avant. `ddd-ts-kit apply-moves --since <version>` le découpe selon le code de chaque identifiant de ligne (`plan-per-story` dans la table des déplacements), et laisse dans `slices.md` ce qui n'est pas une ligne d'une story.

## Pourquoi

Mesuré sur `examples/scheduling` avec la CLI de ce changement, avant et après son propre déplacement par `apply-moves` (les commandes : `status`, `plan-waves`, `worker-scope identity --rows M1.11 --dry-run`) :

| | avant : un seul `slices.md` | après : `slices.md` et `slices/M1.md` |
|---|---|---|
| lignes du plan | 107 | 114 (44 + 70 ; 7 lignes de titres et de liens ajoutées) |
| lignes faites | 9 sur 39 (23 pour cent) | 9 sur 39 |
| lignes du plan que lisent `status` et `plan-waves` | 107 | 114 |
| lignes qu'affiche `status` | 49 | 49 |
| lignes qu'affiche `plan-waves` | 114 | 114 |
| lignes du *briefing* de `worker-scope` | 63 | 63 |

L'exemple planifie un seul jalon, M1, ouvert : le déplacement ne change rien à ce qu'il lit, et les sorties sont identiques ligne à ligne, au fichier nommé près. L'archive ne réduit pas ce que les commandes lisent : `status`, `plan-waves` et le *briefing* lisent encore les fichiers archivés, pour les dépendances et les identifiants qu'ils résolvent. Ce qu'elle réduit, c'est ce qu'elles affichent et ce qu'une personne ou un agent ouvre : une fois M1 clos par `story-check M1 --archive`, `status` ne liste aucune de ses 39 lignes, et le plan ouvert qu'un lecteur ouvre est les 44 lignes de `slices.md` (non exécuté : M1 est ouvert). Un projet qui a livré beaucoup de stories montre les stories en cours, pas toutes celles qu'il a eues.

La fusion, mesurée sur le même plan : deux branches ajoutent chacune les deux lignes d'une story à elles et une ligne de règle, comme `plan-slices` les écrit (à la fin du tableau et à la fin des règles), puis la branche fait entrer le tronc.

| | `git merge` | `merge-trunk` |
|---|---|---|
| un fichier, lignes et lignes de règle | 1 chemin en conflit, `slices.md` | les lignes fusionnent, le texte autour des tableaux a changé des deux côtés : 1 chemin laissé à une personne, sortie 1 |
| un fichier, lignes seules | 1 chemin en conflit | réglé ligne à ligne, 0 laissé, sortie 0 |
| un fichier par story | aucun conflit | rien à régler |

Deux stories planifiées dans un seul fichier entrent en conflit à chaque fusion, et la fusion ligne à ligne de `merge-trunk` ne le règle que quand aucune autre ligne n'a bougé. Deux stories dans deux fichiers ne se rencontrent jamais.

## Ce que cela coûte

- Plus de fichiers : un par story, deux avec une traduction (l'exemple a maintenant `slices/M1.md` et `slices/M1.fr.md`), et un de plus par story close dans l'archive.
- Un lecteur qui cherche « le plan » à un seul endroit trouve un dossier : `slices.md` garde ce que les stories partagent (dans l'exemple, l'introduction et le tableau des permissions), les lignes sont ailleurs. Les commandes nomment les fichiers qu'elles lisent (`Slices (docs/architecture/slices.md, docs/architecture/slices/M1.md)`).
- `story-check --archive` écrit, là où `story-check` lit : la garde lit `--archive` comme une écriture.
- L'archive amène une fusion à elle : une branche archive une story pendant que le tronc lui ajoute une ligne, et git porte la nouvelle ligne dans le fichier archivé sans conflit, là où aucune liste ne la montre ouverte (mesuré : `status` comptait 0 ligne et ne nommait aucun fichier). Une telle ligne est maintenant attrapée : `status` nomme chaque ligne de l'archive non faite, et `verify-merge`, donc `merge-trunk`, s'arrête dessus (`row-open-in-archive`) jusqu'à ce qu'elle revienne dans un fichier ouvert. Une branche qui sort les lignes d'une story d'un `slices.md` unique pendant que le tronc en modifie une laisse la ligne dans les deux fichiers : `merge-trunk` s'arrête sur l'identifiant donné deux fois.
- Une ligne déplacée dans l'archive change le chemin de ses lignes de règle : chaque lien relatif est réécrit depuis sa nouvelle place, par le déplacement.
- `status --json` nomme `slices.files` là où il nommait `slices.file`.

## Ce qui le défait

Un plan dont les stories sont planifiées et closes ensemble (un jalon à la fois, comme l'exemple), où l'archive ne déplace jamais un fichier avant que tout le plan soit fait : le dossier coûte alors des fichiers et ne gagne rien. Ou une fusion du plan qui règle le texte autour des tableaux comme elle règle les lignes, qui ôterait les conflits d'un seul fichier sans dossier.
