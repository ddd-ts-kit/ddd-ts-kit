**English** · [Français](slices.fr.md)

# Slices

`Start with` holds the generator commands as the kit writes and reads them, each whole between
backquotes (`generate command scheduling ...`, without `npx ddd-ts-kit` and `--json`): `plan-waves`
lists them and `prepare-row` runs them. In this example a command runs through
`node scripts/kit.mjs generate <kind> ...` (the kit's CLI, serialised and measured), or
`node scripts/gen.mjs <kind> ...`, which adds `generate` and `--json` itself and prints a summary.
A use case whose words are not in the glossary yet adds them with `--term "<Term>=<meaning>"`.
Owners: `conductor`, `platform`, or the worker of a context, named after it (one worker per
context: `worker-scope` briefs the rows its owner holds). The rows of `scheduling` are briefed in
two batches: the calendars with the waitlist, and the appointments (`briefings/`).

The code of every row is built, but the rows from M1.10 on stay `todo`, as the plan stood when
the workers started: a copy of the example replays them (the end-to-end spec of `merge-trunk`
marks and merges two of them on two branches). On this built tree, `plan-waves` refuses the
adapters of M1.16, M1.21 and M1.32 as already bound, and `prepare-row` a row whose generators
already ran.

The rows of each milestone or story, with the rules of each row, are in a file of their own:
`slices/M1.md` for the milestone M1. `npx ddd-ts-kit story-check M1 --archive` moves it, with its
translation, to `slices/archive/` once the milestone closes.

## Permissions and the element they bear on

Every command and query names its permission and, in its `@Requires(..., { resource })`, the
element the right bears on, as the relationship schema of `src/platform/auth/` knows it. A
permission not listed here is for system actors only (jobs and consumers: resource
`{ type: 'context', id: '<context>' }`, as generated).

| Permission | Resource of the requirement | Who holds it |
|---|---|---|
| `identity:person.register` | context (generated default) | any signed-in person (token) |
| `identity:practice.open` | context | role `network-admin` (token) |
| `identity:member.add`, `identity:member.remove` | `practice:<practiceId>` | managers of the practice |
| `identity:delegation.grant`, `identity:delegation.revoke` | `desk:<practiceId>.<practitionerId>` | the practitioner of the desk, managers of the practice |
| `scheduling:calendar.create` | `desk:<practiceId>.<practitionerId>` | the practitioner of the desk, managers of the practice |
| `scheduling:calendar.set-opening-hours`, `.add-exception`, `.add-time-off`, `.define-appointment-type` | `calendar:<calendarId>` | the practitioner, delegates whose delegation includes availability, managers |
| `scheduling:calendar.browse` | `calendar:<calendarId>` | any signed-in person (token); what they see of each slot depends on `appointment.read` |
| `scheduling:appointment.book`, `scheduling:waitlist.join` | `calendar:<calendarId>`, with `context: { selfService: <the patient is the actor> }` | role `patient` (token) for themselves; the practitioner, delegates and managers for anyone |
| `scheduling:appointment.read` | `appointment:<appointmentId>` | the patient of the appointment; whoever runs its calendar |
| `scheduling:appointment.confirm`, `.cancel`, `.reschedule` | `appointment:<appointmentId>` | the same, then the policies of the patient's notice |
| `scheduling:appointment.complete`, `.mark-no-show` | `appointment:<appointmentId>` | whoever runs its calendar |
| `scheduling:appointment.search` | context | any signed-in person; the search is narrowed by `Access.scope(actor, appointment.read, 'appointment')` |
| `scheduling:agenda.read` | `practice:<practiceId>` | members of the practice; narrowed by `Access.scope(actor, agenda.read, 'calendar')` to the calendars they run |
| `notification:notification.read` | context | any signed-in person; narrowed by `Access.scope(actor, notification.read, 'person')` to themselves |
| `analytics:occupancy.read` | `practice:<practiceId>` | members of the practice; narrowed by `Access.scope(actor, occupancy.read, 'calendar')` to the calendars they measure (their own; all for a manager) |
| `audit:trail.read` | (platform) | role `platform-admin`, read through an elevation over the networks |

Relationships written by the contexts (through a port of their own, in the unit of work of the
command, never by the domain): see rule M1.16 for `identity`; `scheduling` writes
`calendar:<id>#desk@desk:<practiceId>.<practitionerId>`, `calendar:<id>#practice@practice:<practiceId>`,
`appointment:<id>#patient@user:<patientId>` and `appointment:<id>#calendar@calendar:<calendarId>`.
