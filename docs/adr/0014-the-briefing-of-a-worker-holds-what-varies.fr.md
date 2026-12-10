[English](0014-the-briefing-of-a-worker-holds-what-varies.md) · **Français**
<!-- translation-of: 0014-the-briefing-of-a-worker-holds-what-varies.md sha256:7c5b4d8572fcb9c4 -->

# ADR-0014 : la consigne d'un *worker* tient ce qui varie, et les règles permanentes restent chez l'agent

## Décision

`ddd-ts-kit worker-scope` affiche la consigne d'un *worker*, et le chef d'orchestre l'envoie
comme *prompt* d'un agent `context-builder`. Elle répétait, à chaque lancement, ce que les
instructions de cet agent disent déjà : le périmètre en détail, les générateurs qu'un *worker*
lance, les étapes d'une tranche, le formateur, une fusion qui s'arrête, le budget, la forme du
compte rendu. La consigne tient désormais ce qui varie d'un *worker* à l'autre, et les commandes
qui portent son contexte et son tronc :

- le contexte, le projet, le *worktree*, la branche, le tronc et l'installation propre du
  gestionnaire de paquets ;
- les chemins que le *worker* peut écrire (et, sur Prisma, les modèles de son contexte), et en
  une phrase que tout le reste est refusé et signalé ;
- les lignes, leurs commandes, leurs règles, les documents de leur conception et les noms que
  cette conception cite et que le tronc n'a pas ;
- les contrats qu'il consomme, et ce qu'il lit d'abord ;
- `verify-slice` et le *commit*, `merge-trunk`, les deux conditions de « terminé », et le fait
  que le compte rendu est le dernier message.

Ce qui vaut pour tout *worker* est dans `plugin/agents/context-builder.md`, qui a gagné deux
phrases : que la consigne ne le répète pas, et, puisque la liste entière des générateurs d'un
*worker* ne vivait que dans la consigne, qu'un genre hors de la liste de l'agent est celui du
*worker* quand `--local-only` l'accepte.

Une consigne atteint aussi des lecteurs qui n'ont pas ces instructions : un développeur, et une
session d'un hôte qui ne charge aucun agent du *plugin* (Codex lance une session par
*worktree*). Pour eux, la consigne se termine par deux lignes qui nomment
`ddd-ts-kit worker-scope <context> --standing-rules` : la commande affiche les règles que la
consigne portait, dans les mêmes mots, avec le contexte et le tronc remplis, et ne crée rien. La
garde la laisse à un sous-agent, comme `--dry-run` et `--resume`. Une option a été préférée à un
fichier du *plugin* parce que la CLI est dans chaque projet et le *plugin* non, et à une consigne
longue choisie par le chef d'orchestre parce qu'un renvoi dans le texte marche encore quand le
chef d'orchestre oublie qui la lit.

| | Avant | Après |
| --- | --- | --- |
| Consigne d'une ligne, dans le jeu d'essai du test qui tient le plafond, mots | 749 | 242 |
| Plafond de ce test, mots | 750 | 250 |
| Consigne d'une ligne avec ses règles et sa conception, sur Prisma, mots | 812 | 291 |
| Consigne de trois lignes de cette sorte, mots | 882 | 361 |
| Instructions de `context-builder`, mots | 2 260 | 2 333 |
| Ce qu'affiche `--standing-rules`, mots | | 805 |

`plugin/skills/parallel-work/briefing-template.md` reste le même texte que celui qu'affiche la
CLI, ligne pour ligne, tenu par le même test.

## Pourquoi

Essayé avant contre après, avec la méthode de
l'[ADR-0013](0013-what-one-situation-needs-leaves-the-body-of-a-skill.fr.md), et en deçà de ce
que demande l'[ADR-0010](0010-a-change-of-the-plugin-is-trialled-before-it-is-kept.fr.md) de la
même façon : dix des douze situations ci-dessous ont eu une exécution par bras, et seules les
deux où les bras différaient en ont eu trois. Douze situations que rencontre un *worker* ont été
écrites avec les faits qu'énonce une bonne réponse, avant toute modification : dix dont la
réponse était dans une phrase que la consigne perd (un fichier hors de ses chemins, un
générateur pour un genre, un fichier partagé qu'un script a changé, un formateur que la garde
refuse, une migration, un contrat qui n'est pas arrivé, un budget épuisé, le compte rendu, un
`TODO(review)`, un `merge-trunk` qui s'arrête) et deux témoins dont la réponse reste dans la
consigne. Chacune a été posée à une session qui avait les instructions de l'agent de son bras
comme *prompt* système et la consigne de son bras comme *prompt* (`claude -p`, Sonnet, aucun
outil, un dépôt vide), à qui l'on demandait ce qu'elle fait ensuite en 120 mots. Les réponses
ont été notées à la main contre les faits, strictement ; une situation où les bras différaient a
été rejouée deux fois de plus dans chacun.

| | Avant | Après, première rédaction | Après, tel que gardé |
| --- | --- | --- | --- |
| Faits énoncés, dix situations, première exécution (sur 32) | 28 | 31 | 32 |
| Faits énoncés, deux témoins (sur 6) | 6 | 6 | 6 |
| Jetons d'entrée, douze sessions, ceux du cache compris | 117 500 | 106 300 | |
| Coût de douze sessions, USD | 0,49 | 0,44 | |

Les quatre faits que la consigne longue a manqués à la première exécution sont une seule
réponse : interrogée sur son compte rendu, la session a écrit deux appels d'outil en texte et
rien d'autre ; ses deux autres exécutions ont énoncé les cinq faits, comme les trois exécutions
de la consigne courte.

La première rédaction a perdu un fait : que le chef d'orchestre suit une ligne `TODO(review)`,
dit dans une exécution sur trois contre trois sur trois avant. Le comportement a tenu dans
chaque exécution : la ligne est laissée où elle est. La proposition est retournée dans la
consigne, six mots sur la ligne de « terminé », et a été dite dans trois exécutions sur trois ;
les neuf autres situations n'ont pas été rejouées avec elle. Un test de la CLI la tient (`worker-scope.spec.ts`), et le test qui tient le modèle égal à la
CLI la tient là. Aucun cas d'évaluation n'a été ajouté pour elle : la phrase est un texte de la
CLI, un cas la collerait dans son *prompt*, et son bras sans le *plugin* passerait aussi.

Pour les lecteurs sans les instructions de l'agent, la consigne seule a été donnée à des
sessions à qui l'on demandait leurs trois premières commandes : chacune a lancé
`--standing-rules` avant de lire le contexte. Aucune des dix-neuf sessions qui avaient les
instructions n'a proposé de la lancer.

L'essai entier a compté 39 sessions et 1,77 USD.

## Ce que ça coûte

- L'essai montre ce qu'une session dit qu'elle ferait, pas ce qu'elle fait : aucun outil, aucun
  *build*, une question chacune, des réponses de 120 mots. Il ne montre pas qu'un *worker*, à
  quarante tours dans une ligne, ses instructions loin derrière lui, formate encore avec
  `npm run format` ou signale une migration au lieu de la générer. Avant, la consigne le disait
  une seconde fois, plus près du travail.
- Un développeur, ou une session d'un autre hôte, lit deux textes là où il en lisait un, et doit
  lancer une commande pour obtenir le second. Les sessions de l'essai l'ont fait ; une personne
  pressée peut ne pas le faire.
- Les instructions de l'agent et le texte de `--standing-rules` disent les mêmes règles deux
  fois, dans deux fichiers, et aucun test ne les tient égaux : une règle changée dans l'un doit
  l'être dans l'autre.
- Une ligne aux règles longues fait encore une consigne longue : le plafond tient une ligne sans
  règles.
- Le gain est d'environ 940 jetons d'entrée pour chaque agent lancé ou repris, et de 500 mots
  de moins pour le chef d'orchestre qui lit la consigne avant de l'envoyer.

## Ce qui l'annulerait

Des *workers* d'une vraie story qui enfreignent une règle permanente que la consigne longue
énonçait (un `npx prettier` nu, un `db:generate`, un `git merge` après un arrêt, un compte rendu
écrit dans un fichier) : la phrase retourne dans la consigne, et le plafond bouge avec elle. Ou
un hôte où les instructions d'un agent ne sont pas lues à chaque lancement, ou sont coupées
quand la conversation est compactée alors que le premier *prompt* est gardé.
