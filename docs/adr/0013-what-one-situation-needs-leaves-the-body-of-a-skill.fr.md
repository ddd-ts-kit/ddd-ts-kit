[English](0013-what-one-situation-needs-leaves-the-body-of-a-skill.md) · **Français**
<!-- translation-of: 0013-what-one-situation-needs-leaves-the-body-of-a-skill.md sha256:25eef02544b8b0ee -->

# ADR-0013 : ce dont une seule situation a besoin sort du corps d'une *skill*, et les trois plus gros corps reçoivent un plafond

## Décision

Le corps d'une *skill* est lu en entier chaque fois que la *skill* se charge. Les trois corps que
charge un chef d'orchestre, `parallel-work`, `plan-slices` et `story`, étaient les plus gros du
*plugin* et n'avaient pas de plafond. Ils gardent désormais ce dont chaque exécution a besoin, et
ce dont une seule situation a besoin est dans un fichier de référence, nommé dans le corps par
une ligne qui dit quand le lire :

- comment `merge-trunk` règle un registre que remplissent les générateurs, une branche empilée
  et une sortie 3 : trois sections de `plugin/skills/quality-gate/merge-trunk.md` ;
- un chef d'orchestre qui tourne sans personne pour le suivre :
  `plugin/skills/parallel-work/unattended.md` ;
- ce que le générateur et `plan-waves` refusent dans une ligne du plan, avec le correctif qu'ils
  affichent (les genres qui ne prennent pas `--term` ou pas `--module`, l'ordre des commandes
  d'une ligne, une ligne qui efface une personne) : `plugin/skills/plan-slices/rows-reference.md` ;
- `/ddd-ts-kit:story <code> --headless` : `plugin/skills/story/headless.md`.

Ce qu'une commande affiche, ou ce que les instructions d'un agent disent déjà, est dit une fois
dans le corps et n'est pas répété : un agent arrêté est repris par ce que
`worker-scope --resume` affiche sous `next:`, et ce que la garde refuse à un agent est dans le
refus et dans l'agent `context-builder`.

`plugin/skills/bodies.test.mjs` tient les trois corps sous un plafond, leur taille après le
déplacement arrondie à la cinquantaine de mots supérieure. Un fichier de référence n'en a pas :
il n'est lu que dans sa situation.

| Corps | Mots avant | Mots après | Plafond |
| --- | --- | --- | --- |
| `parallel-work` | 4 182 | 3 447 | 3 450 |
| `plan-slices` | 2 416 | 1 848 | 1 850 |
| `story` | 3 001 | 2 741 | 2 750 |

La *skill* `fix` lit toujours les sections 0, 8 et « While working » du corps de `story`. Un
`story/shared.md` qui tiendrait les trois n'a pas été écrit : la story en a besoin à chaque
exécution, son corps nommerait donc un fichier qu'il lit toujours, et une session de `story`
paierait une lecture de plus pour épargner des mots à une session de `fix`.

## Pourquoi

Essayé avant contre après, le *plugin* d'avant le changement contre celui d'après, mais en deçà
de ce que demande l'[ADR-0010](0010-a-change-of-the-plugin-is-trialled-before-it-is-kept.fr.md) :
elle veut au moins deux exécutions par bras, et neuf des douze situations ci-dessous n'en ont eu
qu'une par bras ; seules les trois où les bras différaient en ont eu trois. Douze situations que rencontre un chef
d'orchestre ont été écrites avec les faits qu'énonce une bonne réponse, avant toute
modification : dix dont la réponse se trouve dans un passage déplacé ou raccourci (un registre
que deux *workers* ont changé, un bloc que `merge-trunk` a laissé, un refus de la garde, un agent
arrêté, une branche empilée, une exécution que personne ne suit, un refus de `plan-waves`, une
ligne dans un contexte à modules, une sortie 3, une story sous `--headless`), et deux témoins
dont la réponse reste dans un corps. Chacune a été posée aux deux *plugins* dans un dépôt vide
(`claude -p --plugin-dir <plugin du bras>`, Sonnet, les seuls outils qui lisent), la session
amenée à charger la *skill* et interrogée sur ce qu'elle fait ensuite, en 150 mots. Les réponses
ont été notées à la main contre les faits, strictement ; une situation où les bras différaient a
été rejouée deux fois dans les deux.

| | Avant | Après, première rédaction | Après, tel que gardé |
| --- | --- | --- | --- |
| Faits énoncés, dix situations, première exécution (sur 39) | 38 | 37 | 39 |
| Faits énoncés, deux témoins (sur 6) | 6 | 6 | 6 |
| Situations où un fichier de référence a été lu (sur 10) | 3 | 8 | 8 |
| Jetons d'entrée, douze sessions, ceux du cache compris | 905 000 | 1 164 000 | |
| Coût de douze sessions, USD | 1,19 | 1,21 | |

La première rédaction a perdu deux faits, tous deux dans des passages raccourcis, aucun dans un
passage déplacé vers un fichier : que la garde refuse `npx prettier` et un `npx biome` nu à un
agent, et qu'après « Prompt is too long » un nouveau `context-builder` est lancé avec la consigne
qu'affiche `--fresh`. Les deux phrases sont revenues dans le corps (vingt mots ; une relecture après l'essai en a ajouté quelques autres aux trois corps, non essayés, et les comptes ci-dessus sont les comptes finaux), et les deux
situations, rejouées jusqu'à trois exécutions par bras, ont énoncé chaque fait à chaque exécution
de la rédaction gardée. Le seul fait que le *plugin* d'avant le changement a manqué (ne jamais
résoudre une branche empilée en prenant le côté du tronc d'un fichier entier) l'a été dans une
exécution sur trois, et dans aucune des trois après.

Les deux faits que la première rédaction a perdus sont tenus par deux cas de la suite d'évaluation,
pour qu'une rédaction ultérieure ne puisse pas les perdre en silence :
`plugin/evals/worker-formatter-refusal-stands` et `plugin/evals/stopped-worker-resumed-fresh`.
Aucun n'accorde de *shell*, et chacun, exécuté une fois dans les deux bras de
`claude plugin eval`, a obtenu 1,0 avec le *plugin*, 0 et 0,33 sans lui.

Dans chaque situation dont le passage a été déplacé, la session a lu le fichier que nomme le
corps, dès la première exécution. L'essai entier a compté 42 sessions et coûté 4,14 USD.

## Ce que cela coûte

- Une session qui rencontre l'une de ces situations paie un tour de plus pour lire le fichier :
  sur les douze sessions, les jetons d'entrée ont augmenté de 29 pour cent (le tour relit la
  conversation, depuis le cache) et le coût de deux centimes. L'économie est sur l'autre chemin,
  celui que prend chaque exécution : 735, 568 et 260 mots de moins à chaque chargement du corps.
- `merge-trunk.md` passe de 672 à 1 305 mots, lus quand une fusion s'arrête.
- Un renvoi qui ne dit pas quand lire son fichier est un passage perdu : l'essai a tenu chaque
  renvoi sur une exécution ou trois d'un seul modèle. Il ne montre pas qu'une longue session, le
  corps loin derrière elle, les suit encore.
- Un corps à son plafond refuse la phrase suivante tant qu'une autre n'en sort pas :
  `parallel-work` est à trois mots du sien.

## Ce qui le renverserait

Des sessions d'une vraie story qui rencontrent l'une de ces situations et ne lisent pas le
fichier (un conflit de registre résolu en prenant un seul côté, une exécution sans surveillance
qui rend la main pendant qu'un agent tourne) : le passage retourne dans le corps, et le plafond
bouge avec lui. Ou un hôte qui charge une *skill* par section plutôt qu'en entier, où la taille
d'un corps cesse d'être ce que paie une session.
