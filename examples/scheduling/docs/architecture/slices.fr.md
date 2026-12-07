[English](slices.md) · **Français**
<!-- translation-of: slices.md sha256:93baf825f1fd0a26 -->

# Tranches

La colonne « Commencer par » contient les commandes du générateur telles que le kit les écrit et
les lit, chacune entière entre accents graves (`generate command scheduling ...`, sans
`npx ddd-ts-kit` ni `--json`) : `plan-waves` les liste et `prepare-row` les exécute. Dans cet
exemple, une commande passe par `node scripts/kit.mjs generate <kind> ...` (la CLI du kit,
sérialisée et mesurée), ou par `node scripts/gen.mjs <kind> ...`, qui ajoute lui-même `generate`
et `--json` et affiche un résumé. Un cas d'usage dont les mots ne sont pas encore dans le
glossaire les ajoute avec `--term "<Term>=<meaning>"`. Responsables : `conductor` (le chef
d'orchestre), `platform`, ou le *worker* d'un contexte, qui porte son nom (un *worker* par
contexte : `worker-scope` confie les lignes que tient son responsable). Les lignes de `scheduling`
sont confiées en deux lots : les calendriers avec la liste d'attente, et les rendez-vous
(`briefings/`).

Le code de chaque ligne est construit, mais les lignes à partir de M1.10 restent `todo`, comme
le plan était quand les *workers* ont commencé : une copie de l'exemple les rejoue (la spec de
bout en bout de `merge-trunk` en marque et en fusionne deux sur deux branches).
Sur cet arbre construit, `plan-waves` refuse les adaptateurs de M1.16, M1.21 et M1.32, déjà
liés, et `prepare-row` une ligne dont les générateurs ont déjà tourné.

Les lignes de chaque jalon ou *story*, avec les règles de chaque ligne, sont dans un fichier à
elles : `slices/M1.md` pour le jalon M1. `npx ddd-ts-kit story-check M1 --archive` le déplace,
avec sa traduction, dans `slices/archive/` une fois le jalon clos.

## Les permissions et l'élément sur lequel elles portent

Chaque commande et chaque requête nomme sa permission et, dans son `@Requires(..., { resource })`,
l'élément sur lequel porte le droit, tel que le schéma des relations de `src/platform/auth/` le
connaît. Une permission absente de cette liste est réservée aux acteurs système (*jobs* et
consommateurs : ressource `{ type: 'context', id: '<context>' }`, telle que générée).

| Permission | Ressource de l'exigence | Qui la détient |
|---|---|---|
| `identity:person.register` | contexte (valeur par défaut générée) | toute personne connectée (jeton) |
| `identity:practice.open` | contexte | rôle `network-admin` (jeton) |
| `identity:member.add`, `identity:member.remove` | `practice:<practiceId>` | les responsables du cabinet |
| `identity:delegation.grant`, `identity:delegation.revoke` | `desk:<practiceId>.<practitionerId>` | le praticien du poste, les responsables du cabinet |
| `scheduling:calendar.create` | `desk:<practiceId>.<practitionerId>` | le praticien du poste, les responsables du cabinet |
| `scheduling:calendar.set-opening-hours`, `.add-exception`, `.add-time-off`, `.define-appointment-type` | `calendar:<calendarId>` | le praticien, les délégués dont la délégation comprend les disponibilités, les responsables |
| `scheduling:calendar.browse` | `calendar:<calendarId>` | toute personne connectée (jeton) ; ce qu'elle voit de chaque créneau dépend de `appointment.read` |
| `scheduling:appointment.book`, `scheduling:waitlist.join` | `calendar:<calendarId>`, avec `context: { selfService: <the patient is the actor> }` | rôle `patient` (jeton) pour soi-même ; le praticien, les délégués et les responsables pour n'importe qui |
| `scheduling:appointment.read` | `appointment:<appointmentId>` | le patient du rendez-vous ; qui tient son calendrier (`run`) |
| `scheduling:appointment.confirm`, `.cancel`, `.reschedule` | `appointment:<appointmentId>` | les mêmes, puis les politiques du préavis du patient |
| `scheduling:appointment.complete`, `.mark-no-show` | `appointment:<appointmentId>` | qui tient son calendrier (`run`) |
| `scheduling:appointment.search` | contexte | toute personne connectée ; la recherche est restreinte par `Access.scope(actor, appointment.read, 'appointment')` |
| `scheduling:agenda.read` | `practice:<practiceId>` | les membres du cabinet ; restreint par `Access.scope(actor, agenda.read, 'calendar')` aux calendriers qu'ils tiennent (`run`) |
| `notification:notification.read` | contexte | toute personne connectée ; restreint par `Access.scope(actor, notification.read, 'person')` à elle-même |
| `analytics:occupancy.read` | `practice:<practiceId>` | les membres du cabinet ; restreint par `Access.scope(actor, occupancy.read, 'calendar')` aux calendriers qu'ils mesurent (les leurs ; tous pour un responsable) |
| `audit:trail.read` | (plateforme) | rôle `platform-admin`, lu par une élévation sur les réseaux |

Les relations écrites par les contextes (par un port à eux, dans l'unité de travail de la
commande, jamais par le domaine) : voir la règle M1.16 pour `identity` ; `scheduling` écrit
`calendar:<id>#desk@desk:<practiceId>.<practitionerId>`, `calendar:<id>#practice@practice:<practiceId>`,
`appointment:<id>#patient@user:<patientId>` et `appointment:<id>#calendar@calendar:<calendarId>`.
