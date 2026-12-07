**English** · [Français](scheduling-calendar.fr.md)

# Briefing: scheduling, calendars and waitlist

You build the first of the two batches of rows of the bounded context `scheduling` (the core):
the calendars and the waitlist. Worker name: `scheduling`, the owner of the rows of the context.
The other batch, the appointments ([scheduling-appointment.md](scheduling-appointment.md)), is
built by another agent of the same worker in the same folder at the same time.

Scope
- You own: the aggregates `Calendar` and `Waitlist` with their value objects, repositories,
  builders and tables; the projection of practitioners; the commands, queries and routes of rows
  M1.18, M1.19, M1.20, M1.28, M1.29; the port `SchedulingRelationships` and its adapter (row M1.21: you create them
  with the method for calendars; the appointment batch adds the method for appointments).
- You do not touch: `Appointment`, the `Scheduler`, the appointment commands, the agenda
  projection, the policies. Shared files of the context (`scheduling.permissions.ts`,
  `create-scheduling-tables.schema.ts`, `scheduling.schema.ts`, `scheduling.routes.ts`,
  `CONTEXT.md`): generators write them; when you edit one by hand, read it again just before and
  change only your lines.
- Generators you may run: value-object, entity, domain-event, error, domain-service,
  command, query, route, port, adapter, event-handler, builder, e2e.

The seam with the appointment batch, fixed: it generates the value object `Slot` first
(`Slot.between(startsAt, endsAt, heldUntil)`: start, end of the appointment, end of what it holds
with the buffer; `overlaps(other)`). You provide on `Calendar`, as early as you can, even before
the rules behind it are complete: `slotFor(appointmentTypeId: string, startsAt: Date, now: Date): Slot`
(throws the availability errors of rule M1.22: `OUTSIDE_AVAILABILITY`, `OFF_GRID`,
`BOOKING_TOO_LATE`, `BOOKING_TOO_FAR`, `UNKNOWN_APPOINTMENT_TYPE`), `confirmationDeadlineFor(appointmentTypeId, now): Date | undefined`
(defined when the type needs a confirmation), and the getters `practiceId`, `practitionerId`,
`limit` (future appointments a patient may hold), `timeZone` (a value object with
`dayOf(instant): string`, `YYYY-MM-DD` on the practice's wall clock, written without any library:
`Intl.DateTimeFormat` is enough). Tell it nothing else: it reads your aggregate.
For row M1.29 you need its `Appointment.request(...)` factory: do that row last.

Slices, in this order: M1.18, M1.19, M1.21 (calendar part), M1.20, M1.28, M1.29. Projections have no generator:
write `application/projections/<name>.projection.ts` after the README of `@ddd-ts-kit/kernel`
("Projections") and `@ddd-ts-kit/knex` ("Read models"), and report what the checker says of it.
Row M1.28 reads the agenda read model that the appointment batch builds in row M1.26: agree on
nothing, read its port when it exists; if it does not exist yet when you get there, do M1.29 first.

Done when: your rows are built and tested (daylight-saving days of Europe/Paris included for
availability), no marker is left in your files, eslint, vitest and check are clean on your files.
Follow `docs/architecture/briefings/README.md` for the common rules and the report.
