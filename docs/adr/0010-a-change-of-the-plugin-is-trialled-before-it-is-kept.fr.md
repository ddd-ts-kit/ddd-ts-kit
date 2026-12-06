[English](0010-a-change-of-the-plugin-is-trialled-before-it-is-kept.md) · **Français**
<!-- translation-of: 0010-a-change-of-the-plugin-is-trialled-before-it-is-kept.md sha256:edabb065cc1d9fe0 -->

# ADR-0010 : un changement du plugin est essayé avant d'être gardé

## Décision

Un changement qui guide un agent (un *skill*, un agent, ce que dit la garde ou une consigne) est
essayé dans de vraies sessions avant d'être gardé : la même tâche, le plugin d'avant le
changement contre celui d'après, et le changement est gardé, reformulé ou abandonné selon ce que
les sessions ont fait, non selon ce que la formulation promet. La suite d'évaluations
(`plugin/evals/`, `CONTRIBUTING.md`) tient ce qu'un essai a prouvé, pour qu'une formulation
ultérieure ne le perde pas sans bruit.

Un essai est de l'un de deux genres :

- **Avant et après**, pour une étape qui dialogue avec une personne : deux copies du plugin, le
  même énoncé, la personne jouée par une seconde session qui répond à partir d'une fiche de faits
  fixe et dit ne rien savoir de technique. Chaque bras tourne dans un dépôt vide avec
  `claude -p --setting-sources project --plugin-dir <plugin du bras> --output-format json`, un
  `--resume` par échange. Ce qui est compté : les échanges jusqu'à la clôture de l'étape, les
  questions qui nomment une technologie ou un patron, les règles qui ont leurs deux exemples, ce
  que tient l'artefact, et ce que la personne a dû corriger.
- **Défaut planté**, pour un agent qui lit (un relecteur, un contradicteur) : une fixture avec un
  défaut que les vérifications du kit ne voient pas, et la même fixture saine. Ce qui est
  compté : le défaut trouvé, et ce que l'agent rapporte sur la fixture saine (un constat là est
  un bruit qu'un utilisateur paie).

Deux exécutions par bras au moins ; une exécution d'un juge LLM n'est pas un verdict.

## Ce que les premiers essais ont tranché

| Changement | Essai | Ce qu'il a montré | Gardé comme |
| --- | --- | --- | --- |
| La découverte en quatre passes (#983) | avant et après, une outilthèque tenue par des bénévoles, une responsable qui n'est pas développeuse, deux sessions par bras | les nouvelles passes demandent qui voit quoi, ce qu'on garde sur les personnes, qui a fait quoi et les volumes, en mots simples, et la question de clôture est une question à laquelle la responsable peut répondre (l'ancienne, « chaque besoin apparaît-il comme une commande et un événement ? », a reçu « je ne sais pas, je ne suis pas développeuse ») ; mais « un exemple est donné par le responsable, jamais inventé » a laissé 12 et 15 cases à remplir et gardé la découverte ouverte dans les deux sessions | gardée, avec les exemples calculés par l'agent et soumis à la responsable pour un oui ou une correction, marqués `(proposed)` jusque-là, et la relecture écrite dans le message (#992) ; rejouée deux fois : aucune case à remplir, l'étape se clôt en trois ou quatre échanges, et les exemples ont fait apparaître les points flous des règles (le premier jour de retard, qui prononce une suspension) |
| Trois lentilles d'`architecture-reviewer` (#983 : une règle tenue sur un seul chemin, une projection qui dépend de l'ordre d'arrivée, un gestionnaire qui efface ce qu'un autre a écrit) | défaut planté, l'exemple scheduling avec une règle vérifiée dans un seul gestionnaire et une projection qui perd un report arrivé en premier, deux exécutions par bras | les deux bras ont trouvé les deux défauts ; le nouveau bras les a nommés et a écrit la ligne `TODO(review)`, mais a classé deux fois l'écriture perdue en non bloquante | gardées, avec la ligne de gravité qui dit qu'une telle écriture et une telle règle sont bloquantes (#992) ; il n'est pas montré que les lentilles trouvent plus que le modèle seul |
| `boundary-challenger` (#987) | défaut planté, les contextes de scheduling avec les disponibilités séparées des réservations, contre le découpage livré par l'exemple, deux exécutions chacun | la séparation trouvée à chaque exécution, avec la règle « jamais deux rendez-vous sur un créneau » nommée comme une vérification à travers deux contextes (traversées 12, 13 et 11 contre 8, 9 et 5) ; sur le découpage livré, une exécution sur deux a mis en tête un découpage concurrent sur une marge d'une traversée | gardé, avec une marge : un écart d'une ou deux traversées est rapporté comme égal, et les signaux d'alerte et les questions passent en tête (#994) ; rejoué : « égal » sur le découpage livré, la séparation toujours trouvée |
| Quatre cas d'évaluation sur les étapes 1 à 6 (#988) | chaque cas une fois dans les deux bras de `claude plugin eval` | avec le plugin 1,0 sur chacun ; sans lui de 0 à 0,5 ; deux cas étaient faux au début (un juge demandait un fichier qu'il ne voit pas, un *prompt* ne tapait pas la commande d'un *skill* que seule une personne lance) | gardés après correction des deux cas (#996) |

## Pourquoi

Le plugin est un texte lu par un modèle, et aucun test unitaire ne le lit. Une formulation qui
se lit bien peut bloquer une personne (les exemples ci-dessus), ajouter du bruit (le
contradicteur ci-dessus), ou ne rien faire que le modèle ne faisait déjà (les lentilles
ci-dessus), et rien de cela ne se voit avant qu'une session l'exécute. Un essai coûte quelques
dollars et une heure ; une formulation qui bloque chaque responsable qui n'est pas développeur
coûte à chacun une découverte.

## Ce que cela coûte

Chaque essai, ce sont des sessions sur l'identifiant du mainteneur, de quelques centimes à
quelques dollars chacune, et la personne jouée par un modèle répond avec plus de patience qu'une
vraie. Un essai mesure un énoncé de besoins ou une fixture : il distingue un changement qui
échoue d'un changement qui marche là, non d'un changement qui marche partout.

## Ce qui le renverserait

Une suite de cas d'évaluation assez large pour qu'un changement soit jugé en la lançant, sans
essai écrit pour l'occasion ; cet enregistrement dirait alors quels cas représentent quel genre
de changement.
