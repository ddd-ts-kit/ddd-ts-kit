[English](for-the-owner.md) · **Français**
<!-- translation-of: for-the-owner.md sha256:6d9171100076435c -->

# Pour le responsable du projet : ce que l'agent vous demande, et ce que vous décidez

**Résumé.** Vous êtes responsable du projet et vous n'êtes peut-être pas développeur. L'agent
vous interroge sur votre métier, montre ce qu'il a compris et attend votre oui. Cette page décrit
ce que les *skills* du *plugin* disent aujourd'hui à l'agent de faire ; le
[démarrage rapide](../../README.fr.md#démarrage-rapide) dit comment une session s'ouvre.

## Dites que vous n'êtes pas développeur

Dites-le, ou répondez « je ne sais pas » à un choix technique. L'agent ne vous demande alors que
des faits du métier et écrit `owner profile: business` parmi les décisions du plan. Dès lors, il
prend lui-même l'option recommandée de chaque choix technique et l'enregistre comme provisoire,
avec ce que coûte d'en changer, en une phrase simple.

## Ce qu'on vous demande d'abord

L'agent écrit une première version à partir de ce que vous avez énoncé, puis ne demande que ce
que vos besoins ne disent pas : une question à la fois, sa réponse recommandée en premier, ou
cinq au plus ensemble. Il travaille en quatre passes, chacune close avant la suivante.

| Passe | Ce que vous voyez | Close quand |
|---|---|---|
| 1. Ce qui se passe | qui demande quoi, et ce qui se passe ensuite | chacun de vos besoins y figure |
| 2. Exemples | pour chaque règle, un cas qu'elle accepte et un cas qu'elle refuse, avec des chiffres et des dates | vous avez dit oui aux exemples, ou les avez corrigés |
| 3. Rien en suspens | comment finit chaque chose que vous suivez, chaque échéance, un système extérieur en panne, qui voit quoi | rien ne reste sans issue |
| 4. Relecture | un paragraphe par rôle, « une journée de » ce rôle, dans le message | vous reconnaissez votre métier |

L'agent écrit les exemples et vous les jugez. Pour la règle « une commande ne peut pas être payée
deux fois », il montre un cas accepté, « commande 12, impayée, payée 40,00 le 3 mai », et un cas
refusé, « commande 12, payée le 3 mai, payée de nouveau le 4 mai ». Une issue qu'il ne peut pas
déduire de ce que vous avez dit (« le premier jour de retard est-il le 11 mai, ou le 10 ? ») est
la question qu'il pose. Ce à quoi vous ne pouvez pas répondre est gardé comme point ouvert,
jamais deviné.

Il demande aussi, dans vos mots : qui voit quoi, ce que le système garde sur une personne, s'il
doit dire qui a fait quoi, si les états passés doivent être montrés de nouveau, si plusieurs
organisations s'en servent, et combien il y a de chaque chose.

## Le oui qui clôt chaque étape

Une étape est faite sur votre oui, jamais sur le jugement de l'agent. La première se clôt sur :
« est-ce votre métier tel que vous le raconteriez, et les exemples sont-ils justes ? » Chaque
étape suivante se termine elle aussi sur une question, posée, une fois que vous avez dit ne pas
être développeur, comme ce à quoi un oui vous engage (« la facturation ne modifie jamais une
commande : est-ce bien cela ? »). L'agent dit alors ce qui a été décidé et ce qui vient ensuite,
et s'arrête. Revenir en arrière est normal. Sauter une étape est votre décision : l'agent nomme
ce que cela coûte et demande une fois.

## Les critères, avant qu'ils soient verrouillés

Pour chaque demande ultérieure (une *story*), l'agent pose d'un coup toutes les questions dont la
réponse change quelque chose, chacune avec une option recommandée et son coût. Il montre ensuite
les critères tels qu'ils sont écrits, dans votre langue, chacun avec un exemple de ce qui est
envoyé et de ce qui revient, et demande une fois : « est-ce ce que vous observeriez ? » Votre
correction est écrite dans le critère. Lisez-les avec soin : les tests sont verrouillés sur eux
avant tout code.

## Les décisions `D<n>`, et « provisoire »

Après ce oui, l'agent ne s'arrête plus pour demander. Une question qui survient devient une
décision provisoire : l'option la plus facile à défaire, enregistrée comme `D1`, `D2`, avec le
quoi, le pourquoi, les alternatives et l'endroit. Le rapport vous les soumet une à une, avec une
ligne `Fate:` sous l'une de trois formes :

```markdown
Fate: accepted, in <the document that now holds it>
Fate: reversed by <the change that undoes it>
Fate: open: <why it still waits>; owner: <who settles it>
```

Une décision n'est acceptée qu'une fois votre accord donné. La façon dont le système est découpé,
et dont ses parties dépendent les unes des autres, ne se décide jamais ainsi : elle est demandée
au début, ou l'agent s'arrête et rapporte la question.

## Ce qu'on ne vous demande jamais

- Une question de technique, ou une question dont la réponse ne change rien à ce qui s'écrit
  ensuite.
- De fournir les exemples, ou de remplir une case vide : l'agent propose, vous jugez.
- De vérifier que chaque désaccord entendu est listé : il le vérifie lui-même.
- Une règle et son exemple de nouveau, dans une *story*, une fois que vous les avez confirmés.

## Voir aussi

- [Parcours d'une story](story-workflow.fr.md) : les mêmes étapes, pour le développeur qui mène
  la session
- [Méthodologie](methodology.fr.md) : chaque étape et ce que coûte de la sauter
