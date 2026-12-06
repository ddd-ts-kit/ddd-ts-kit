[English](discovery.md) · **Français**
<!-- translation-of: discovery.md sha256:ac489ecaa3bcca6b -->

# Découverte du domaine

Un *event storming* léger, par écrit, à partir de `needs.md`. Les mots sont ceux des cabinets.

## Chronologie

| # | Acteur | Commande | Événement du domaine | Ensuite (politique) | Doit voir (modèle de lecture) |
|---|---|---|---|---|---|
| 1 | Personne (première connexion) | Enregistrer la personne | Personne enregistrée | | |
| 2 | Administrateur de la plateforme | Ouvrir un cabinet | Cabinet ouvert | chaque fois qu'un cabinet est ouvert, le premier responsable en est membre | |
| 3 | Responsable de cabinet | Ajouter un membre (praticien, assistant, responsable) | Membre ajouté | chaque fois qu'un praticien a été ajouté, scheduling le connaît | Membres du cabinet |
| 4 | Responsable de cabinet | Retirer un membre | Membre retiré | chaque fois qu'un membre est retiré, ses délégations prennent fin | Membres du cabinet |
| 5 | Praticien, responsable de cabinet | Accorder une délégation (à un assistant, jusqu'à une date, avec ou sans les disponibilités) | Délégation accordée | | Assistants du cabinet |
| 6 | Praticien, responsable de cabinet | Révoquer une délégation | Délégation révoquée | | Délégations données |
| 7 | Le temps (toutes les 5 minutes) | Faire expirer les délégations | Délégation expirée | | |
| 8 | Praticien, responsable de cabinet | Créer un calendrier | Calendrier créé | chaque fois qu'un calendrier est créé, analytics le suit | Praticiens du cabinet |
| 9 | Praticien, délégué avec les disponibilités, responsable de cabinet | Fixer les horaires d'ouverture | Horaires d'ouverture fixés | | Le calendrier |
| 10 | idem | Ajouter une exception (jour fermé, ouverture exceptionnelle) | Exception ajoutée | | Le calendrier |
| 11 | idem | Ajouter une indisponibilité | Indisponibilité ajoutée | | Rendez-vous de la période |
| 12 | idem | Définir un type de rendez-vous (durée, grille, battement) | Type de rendez-vous défini | | |
| 13 | Patient, délégué, praticien, responsable de cabinet | Réserver un rendez-vous | Rendez-vous réservé (ou Rendez-vous demandé quand le type demande une confirmation) | chaque fois qu'il est réservé, prévenir le patient ; analytics le compte | Créneaux libres d'un jour |
| 14 | Patient | Confirmer le rendez-vous | Rendez-vous confirmé | chaque fois qu'il est confirmé, prévenir le patient | Mes rendez-vous |
| 15 | Le temps (toutes les 5 minutes) | Faire expirer les rendez-vous non confirmés | Rendez-vous expiré | chaque fois qu'il a expiré, proposer le créneau à la liste d'attente | |
| 16 | Patient, délégué, praticien, responsable de cabinet | Déplacer le rendez-vous | Rendez-vous déplacé | chaque fois qu'il est déplacé, prévenir ; proposer l'ancien créneau à la liste d'attente | Créneaux libres, le rendez-vous |
| 17 | Patient (jusqu'à 24 h avant), délégué, praticien (avec un motif), responsable de cabinet | Annuler le rendez-vous | Rendez-vous annulé | chaque fois qu'il est annulé, prévenir ; proposer le créneau à la liste d'attente ; analytics le compte | Mes rendez-vous, le jour d'un calendrier |
| 18 | Praticien, délégué, responsable de cabinet | Terminer le rendez-vous | Rendez-vous terminé | analytics le compte | Le jour d'un calendrier |
| 19 | Praticien, délégué, responsable de cabinet | Marquer une absence | Rendez-vous marqué en absence | analytics le compte | Le jour d'un calendrier |
| 20 | Patient | Rejoindre la liste d'attente (calendrier, jour, type de rendez-vous) | Liste d'attente rejointe | | Un jour complet |
| 21 | Système (politique de 15, 16, 17) | Proposer le créneau libéré | Créneau proposé (à la première personne en attente à qui il convient, retenu jusqu'à une échéance) | chaque fois qu'un créneau est proposé, prévenir la personne en attente | Personnes en attente du jour, dans l'ordre |
| 22 | Patient (la personne en attente) | Accepter la proposition | Proposition acceptée, puis Rendez-vous réservé | | La proposition |
| 23 | Le temps (chaque minute) | Faire expirer les propositions | Proposition expirée | chaque fois qu'une proposition expire, proposer le créneau à la personne suivante | |
| 24 | Le temps (toutes les 15 minutes) | Envoyer les rappels dus | Rappel envoyé (une fois par rendez-vous et par début) | | Rendez-vous qui commencent dans 24 h |
| 25 | Système (politique de 13, 14, 16, 17, 21) | Envoyer une notification | Notification envoyée, ou Notification en échec | | Coordonnées de la personne |
| 26 | Le temps (chaque nuit) | Vérifier l'occupation (construit, puis retiré après la livraison : l'occupation est mesurée au moment où elle est lue, voir `slices/M1.md`, note de M1.37) | Occupation vérifiée | | |
| 27 | Responsable de cabinet, praticien | (lectures) | | | Occupation, annulations, absences par calendrier et par jour |
| 28 | Support | (lectures au nom d'un utilisateur) | | chaque regard est enregistré | Ce que voit l'utilisateur |
| 29 | Administrateur de la plateforme | (lectures) | | | Qui a fait quoi, à qui on a refusé quoi |

## Systèmes externes

| Système | Utilisé pour | Sens | Ce qui se passe quand il est indisponible |
|---|---|---|---|
| Keycloak | la connexion, l'identité et le rôle d'une personne | entrant (jetons) | personne ne se connecte ; rien n'est perdu |
| Fournisseur de courriel | confirmations, rappels, avis | sortant | la notification fait l'objet de nouvelles tentatives, puis est mise de côté et signalée ; le rendez-vous n'est pas affecté |
| Outil de suivi des erreurs (protocole Sentry) | échecs inattendus | sortant | les échecs sont toujours journalisés |
| Backend de traces (OTLP) | traces | sortant | rien d'autre n'est affecté |

## Règles et exemples

Les exemples portent sur un calendrier d'un cabinet de Paris, ouvert de 09:00 à 12:00 et de
14:00 à 18:00, qui propose une consultation de 30 minutes sur une grille de 30 minutes, avec ce
qu'un calendrier reçoit à sa naissance : un préavis de 2 heures, un horizon de 90 jours, une
limite de 3. Les heures sont celles de l'horloge murale du cabinet ; le lundi 2 mars 2026 et le
mardi 10 mars 2026 sont des jours ordinaires.

| Règle | Accepté | Refusé |
|---|---|---|
| Les horaires d'ouverture sont des heures murales du fuseau horaire du cabinet ; un jour de 23 ou 25 heures les garde. | Ouvert de 09:00 à 18:00 : le dimanche 29 mars 2026, jour où l'heure avance, et le dimanche 25 octobre 2026, jour où elle recule, une consultation à 09:00 et une à 17:30 sont prises. | Les deux mêmes jours, une consultation à 08:30 (avant l'ouverture) ou à 18:00 (à la fermeture) : refusée. |
| Un créneau commence sur la grille de son type de rendez-vous, dure sa durée, et se trouve dans une seule plage d'ouverture de ce jour. | Une consultation à 11:30 le 2 mars, qui finit à 12:00 ; un acte de 150 minutes sur une grille de 30 à 14:00, qui finit à 16:30. | Une consultation à 09:10, entre deux pas de la grille ; l'acte de 150 minutes à 11:00, qui déborderait sur la pause de midi ; une consultation à 12:00 ou à 08:30. |
| Une exception remplace les horaires hebdomadaires de son jour : fermé, ou d'autres plages. | Le mardi 3 mars ouvert par une exception de 20:00 à 21:00 : une consultation à 20:00 est prise. | Ce mardi à 09:00, une heure hebdomadaire que l'exception a remplacée : refusée. Le lundi 2 mars fermé par une exception : 09:00 refusée. |
| Une indisponibilité ferme tout ce qu'elle couvre, ouvertures exceptionnelles comprises. | Une indisponibilité le 2 mars de 09:15 à 10:00 : une consultation à 10:00 est prise. | La même indisponibilité : une consultation à 09:00 (elle finirait à 09:30, dedans) ou à 09:30 : refusée, même un jour qu'une exception a ouvert. |
| Un battement après un rendez-vous fait partie du temps qu'il occupe sur le calendrier. | Un acte de 45 minutes avec un battement de 15 réservé à 09:15 occupe le calendrier jusqu'à 10:15 : une consultation à 10:30 est prise. Un acte de 30 minutes avec un battement de 20 à 11:30 finit à la fermeture et est pris, son battement courant jusqu'à 12:20. | L'acte de 09:15 étant tenu, une consultation à 10:00 commence dans son battement : refusée. |
| Un rendez-vous ne chevauche jamais un autre rendez-vous actif du même calendrier, ni une indisponibilité, et ne sort pas des horaires d'ouverture. Deux réservations d'un même créneau au même instant : exactement une gagne. | 09:00 le 2 mars est libre : pris. 09:00 occupé sur le calendrier d'un autre praticien ne gêne pas. | 09:00 déjà tenu par un rendez-vous actif de ce calendrier : refusé. Deux patients demandent 09:00 au même instant : l'un l'obtient, l'autre apprend que l'heure est prise. |
| Fenêtre de réservation : pas avant le préavis minimal du calendrier, pas après son horizon maximal. | Réservé le 2 mars à 07:00 pour 09:00 le même jour : exactement les 2 heures de préavis. | Réservé le 2 mars à 07:30 pour 09:00 (1 heure 30 de préavis) ; réservé le 1er novembre 2025 pour le 2 mars 2026 (au-delà des 90 jours d'horizon). |
| Un patient détient au plus N rendez-vous futurs actifs avec le même praticien (N appartient au calendrier ; 3 par défaut). | Le 2 mars, un patient tient le 10 et le 17 mars avec le praticien et réserve le 24 mars : le troisième. Un rendez-vous déjà terminé, annulé ou passé, ou pris avec un autre praticien, ne compte pas. | Tenant le 10, le 17 et le 24 mars avec le praticien, le patient demande le 31 mars : refusé. |
| Un type de rendez-vous qui demande une confirmation donne un rendez-vous demandé, qui retient son créneau et expire quand il n'est pas confirmé à temps. | Demandé le 20 février à 09:00, confirmé par le patient le 21 février à 08:00 : réservé. | Pas confirmé le 21 février à 09:00, 24 heures après la demande : il expire à cette heure, son créneau est de nouveau libre et proposé à la liste d'attente ; une confirmation à 10:00 est refusée. |
| Déplacer déplace la réservation : jamais deux créneaux, jamais aucun. | Un rendez-vous du 10 mars à 09:00 déplacé à 14:00 : 09:00 est libre dès que 14:00 est tenu, et la limite du patient le compte une fois. | Déplacé à 10:00, qu'un autre rendez-vous tient : refusé, et le rendez-vous reste à 09:00. |
| Une annulation enregistre qui (le patient ou le cabinet) et le motif ; le cabinet en donne toujours un. | Le patient annule sans un mot ; le praticien annule avec « praticien malade ». | Le cabinet annule sans motif, ou avec des espaces seulement : refusé, le rendez-vous reste tel quel. |
| Un patient annule ou déplace jusqu'à 24 heures avant le début. | Un rendez-vous du 10 mars à 09:00, annulé ou déplacé par son patient le 9 mars à 09:00, exactement 24 heures avant. | Le même patient le 9 mars à 09:01 : refusé ; le cabinet peut toujours annuler, à tout moment, avec un motif. |
| Terminé et absence ne se disent qu'après le début. Un rendez-vous annulé, expiré, terminé ou marqué en absence ne change plus. | Le rendez-vous du 10 mars à 09:00 marqué terminé à 09:30, ou en absence à 09:20. | Marqué terminé à 08:50, avant son début : refusé. Un rendez-vous annulé que l'on déplace, annule de nouveau ou marque terminé : refusé. |
| La liste d'attente d'un calendrier et d'un jour est servie dans l'ordre d'arrivée ; une proposition est retenue 30 minutes pour une personne en attente, puis passe à la suivante ; une personne en attente n'est servie qu'une fois. | Le mardi 10 mars est complet. A s'inscrit le 2 mars à 08:00, B à 08:10. Le 9 mars à 11:00, le 09:00 du 10 mars est annulé : il est retenu pour A jusqu'à 11:30 ; A ne le prend pas : à 11:30 il est retenu pour B jusqu'à 12:00. Une personne qui attend pour un acte de 60 minutes est passée pour ce moment de 30 minutes. | A s'inscrit de nouveau pour le 10 mars, pour un autre type de rendez-vous : refusé, A attend déjà. Une fois un moment proposé, A ne se voit pas proposer le suivant. Un moment libéré à 07:30 pour 09:00 le même jour n'est proposé à personne : il est dans les 2 heures de préavis. |
| Un rappel par rendez-vous et par début : un rendez-vous déplacé fait l'objet d'un nouveau rappel pour son nouveau début. | Le rendez-vous du 10 mars à 09:00 est rappelé une fois, à partir du 9 mars à 09:00 (les rappels partent toutes les 15 minutes). Déplacé au 12 mars à 14:00 après son rappel, il est rappelé de nouveau à partir du 11 mars à 14:00. | Un second rappel pour le 10 mars à 09:00 : pas envoyé. Un rendez-vous annulé avant son rappel : aucun rappel. |
| Une délégation couvre les calendriers d'un praticien dans un cabinet, pour un assistant de ce cabinet ; elle prend fin à sa date, à sa révocation, ou quand l'un des deux quitte le cabinet. | Un praticien accorde à un assistant du cabinet une délégation jusqu'au 31 mars 2026 : l'assistant réserve, déplace et annule sur les calendriers de ce praticien. | L'assistant réserve sur le calendrier d'un autre praticien du cabinet : refusé. À partir du 31 mars (vérifié toutes les 5 minutes), après une révocation, ou dès que l'un des deux quitte le cabinet : refusé. Une délégation à une personne qui n'est pas assistant du cabinet, une qui finit dans le passé, ou une seconde active pour le même couple : refusée. |
| Un délégué ne change les disponibilités que lorsque la délégation le dit. | Un assistant dont la délégation comprend les disponibilités ajoute une indisponibilité au calendrier du praticien. | Un assistant dont la délégation ne les comprend pas fixe les horaires d'ouverture : refusé ; il réserve, déplace et annule toujours. |
| Un responsable de cabinet gère chaque calendrier de son cabinet et rien d'un autre. | Le responsable du cabinet P annule, avec un motif, un rendez-vous sur n'importe quel calendrier de P, et lit l'agenda de P. | Le même responsable lit l'agenda du cabinet Q, ou réserve sur l'un de ses calendriers : refusé. |
| Dans une vue partagée, un patient voit un créneau pris comme occupé, sans le nom. | Un patient qui regarde le jour du 10 mars voit que 09:00 est occupé. | Le nom du patient qui tient 09:00 : jamais montré à un autre patient. |
| Le support lit au nom d'un utilisateur, n'écrit jamais, et chaque regard est enregistré. | Le support regarde les rendez-vous d'un patient en son nom ; le regard est enregistré, avec qui et quand. | Le support, au nom de ce patient, annule un rendez-vous : refusé, et le refus est enregistré. |

## Cycles de vie

| Chose | États, dans l'ordre | Finit quand |
|---|---|---|
| Rendez-vous | demandé (son type demande une confirmation) ou réservé ; un rendez-vous demandé devient réservé quand son patient le confirme ; l'un comme l'autre peut être déplacé | annulé, tant qu'il est demandé ou réservé ; expiré, quand il est demandé et n'est pas confirmé dans les 24 heures ; terminé ou en absence, après son début. Aucun des quatre ne change plus |
| Proposition d'un créneau libéré | retenue pour une personne en attente, qui quitte la liste d'attente avec elle | prise par la personne en attente (le rendez-vous est réservé), ou expirée après 30 minutes (au début du créneau, s'il vient avant), et le créneau est alors proposé à la personne suivante |
| Attente sur une liste d'attente | en attente, dans l'ordre d'arrivée, pour un calendrier et un jour | un créneau libéré est proposé à la personne en attente ; les besoins ne disent rien de quitter une liste d'attente, ni d'un jour passé |
| Délégation | active | sa date de fin est atteinte, elle est révoquée, ou le praticien ou l'assistant quitte le cabinet |
| Appartenance à un cabinet | membre, avec un rôle | retiré par un responsable ; le dernier responsable d'un cabinet ne peut pas être retiré |
| Rappel | prévu 24 heures avant le début, envoyé | envoyé une fois ; retiré quand son rendez-vous est annulé ou expire avant lui ; prévu de nouveau pour un nouveau début |
| Notification | envoyée, ou en échec : essayée trois fois, puis mise de côté et signalée | envoyée ; elle ne change plus ensuite |

## Ce que le système doit tenir

| Question | Réponse du responsable |
|---|---|
| Qui voit quoi | un patient voit ses propres rendez-vous et, dans le jour d'un calendrier, un moment pris comme occupé, sans le nom ; un praticien voit ses calendriers et ce qui y est réservé ; un assistant, les calendriers des praticiens qui lui ont délégué ; un responsable de cabinet, chaque calendrier de son cabinet et rien d'un autre ; l'occupation d'un calendrier est lue par son praticien et par les responsables de son cabinet ; ce que l'équipe écrit sur un rendez-vous n'est jamais montré à son patient ; le support voit ce que voit un utilisateur, en son nom |
| Sur les personnes | le nom et l'adresse électronique de chaque personne ; l'adresse où partent ses courriels ; pour chaque rendez-vous, son patient, la note de l'équipe, le motif d'une annulation et les documents que le cabinet a joints, qui touchent à la santé ; pour chaque patient d'un cabinet, les rendez-vous qu'il a manqués ou annulés. Une personne peut demander à être oubliée : son nom et ses adresses sont supprimés, et ses rendez-vous ne disent plus qui elle était |
| Qui a fait quoi | chaque action et chaque refus, avec qui et quand, y compris chaque regard du support au nom d'un utilisateur ; la plateforme le lit |
| États passés | un rendez-vous ne montre que son état actuel ; l'assiduité d'un patient dans un cabinet est gardée comme un historique, chaque absence et chaque annulation dans l'ordre où elle est arrivée |
| Plusieurs organisations | oui : chaque réseau de cabinets a ses propres données, qu'un autre réseau ne lit ni ne change jamais ; dans un réseau, les cabinets sont tenus à part par qui appartient à quel cabinet (décidé après la découverte, ADR-0003) |
| Volumes | non précisés dans les besoins |

## Une journée de

- Patient : le matin, il regarde les moments libres de la journée d'un praticien et réserve une
  consultation pour mardi prochain à 09:00 ; il ne peut pas réserver moins de deux heures à
  l'avance, ni plus de quatre-vingt-dix jours à l'avance, ni tenir un quatrième rendez-vous à
  venir avec le même praticien. Un courriel le confirme ; quand le genre de rendez-vous le
  demande, il confirme dans la journée, sinon le moment est rendu. La veille, à la même heure, un
  rappel arrive. Jusqu'à 24 heures avant, il déplace ou annule lui-même ; plus tard, il appelle le
  cabinet. Quand le jour qu'il veut est complet, il s'inscrit sur sa liste d'attente et, quand un
  moment se libère, il reçoit un courriel et a trente minutes pour le prendre.
- Praticien : il fixe les horaires de ses calendriers, le matin et l'après-midi, ferme un jour,
  ouvre une soirée, prend une semaine de congé une fois les rendez-vous qu'elle contient déplacés
  ou annulés, et décrit les genres de rendez-vous qu'il donne, avec leur durée, leur pas et la
  pause qui les suit. Dans la journée, il suit son agenda et, une fois chaque rendez-vous
  commencé, dit s'il a eu lieu ou si le patient n'est pas venu ; il annule quand il le doit, et
  dit pourquoi. Il laisse un assistant tenir ses calendriers jusqu'à une date, avec ou sans les
  horaires, et regarde l'occupation, les annulations et les absences de chaque jour.
- Assistant : à l'accueil, au téléphone, il réserve, déplace et annule sur les calendriers des
  praticiens qui lui ont délégué, et seulement ceux-là ; pour le cabinet, il peut annuler à tout
  moment, avec un motif. Il ne change les horaires ou n'ajoute une indisponibilité que lorsque la
  délégation le dit. Quand la délégation atteint sa date, est retirée, ou que l'un d'eux quitte le
  cabinet, ces calendriers ne sont plus les siens.
- Responsable de cabinet : il ajoute les praticiens, les assistants et les autres responsables du
  cabinet et retire ceux qui partent, jamais le dernier responsable. Il tient chaque calendrier du
  cabinet comme le ferait un praticien, et ne voit rien d'un autre cabinet. Il suit l'occupation,
  les annulations et les absences de chaque calendrier, jour après jour.

## Mots à plusieurs sens

| Mot | Sens pour qui |
|---|---|
| Calendrier | pour un praticien : l'agenda qu'il ouvre à la réservation ; pour analytics : une ligne dont l'occupation est mesurée |
| Patient | pour scheduling : la personne pour qui est un rendez-vous ; pour identity : une personne comme une autre ; pour notification : un destinataire |
| Praticien | pour identity : un membre d'un cabinet avec ce rôle ; pour scheduling : le propriétaire de calendriers |
| Créneau | pour un patient : un moment qu'il peut réserver ; pour la liste d'attente : un moment qui a été libéré et qui est proposé |
| Annulation | pour scheduling : une fin de rendez-vous avec une partie et un motif ; pour analytics : un nombre par jour |
| Membre | pour identity : une personne avec un rôle dans un cabinet ; scheduling ne connaît que les praticiens |

## Points chauds

- Une organisation regroupe-t-elle plusieurs cabinets ? Pas dans les besoins : le cabinet est l'unité gardée à part. *Product owner*.
- Un patient peut-il déplacer dans les 24 heures ? Pris comme non, comme pour l'annulation. *Product owner*.
- L'indisponibilité est-elle refusée quand des rendez-vous y existent déjà ? Pris comme : refusée, le cabinet les annule ou les déplace d'abord. Praticiens.
- Une absence compte-t-elle dans la limite du patient, ou bloque-t-elle la réservation ? Pas demandé. *Product owner*.
- Quel canal pour les notifications au-delà du courriel ? Le courriel seulement pour l'instant. *Product owner*.
