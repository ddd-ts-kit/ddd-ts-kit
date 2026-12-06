**English** · [Français](discovery.fr.md)

# Domain discovery

Light event storming in writing, from `needs.md`. The words are those of the practices.

## Timeline

| # | Actor | Command | Domain event | Then (policy) | Needs to see (read model) |
|---|---|---|---|---|---|
| 1 | Person (first sign-in) | Register person | Person registered | | |
| 2 | Platform admin | Open practice | Practice opened | whenever Practice opened, the first manager is a member | |
| 3 | Practice manager | Add member (practitioner, assistant, manager) | Member added | whenever a practitioner was added, scheduling knows them | Members of the practice |
| 4 | Practice manager | Remove member | Member removed | whenever Member removed, their delegations end | Members of the practice |
| 5 | Practitioner, practice manager | Grant delegation (to an assistant, until a date, with or without availability) | Delegation granted | | Assistants of the practice |
| 6 | Practitioner, practice manager | Revoke delegation | Delegation revoked | | Delegations given |
| 7 | Time (every 5 minutes) | Expire delegations | Delegation expired | | |
| 8 | Practitioner, practice manager | Create calendar | Calendar created | whenever Calendar created, analytics follows it | Practitioners of the practice |
| 9 | Practitioner, delegate with availability, practice manager | Set opening hours | Opening hours set | | The calendar |
| 10 | same | Add exception (closed day, exceptional opening) | Exception added | | The calendar |
| 11 | same | Add time off | Time off added | | Appointments of the period |
| 12 | same | Define appointment type (duration, grid, buffer) | Appointment type defined | | |
| 13 | Patient, delegate, practitioner, practice manager | Book appointment | Appointment booked (or Appointment requested when the type asks for a confirmation) | whenever booked, notify the patient; analytics counts it | Free slots of a day |
| 14 | Patient | Confirm appointment | Appointment confirmed | whenever confirmed, notify the patient | My appointments |
| 15 | Time (every 5 minutes) | Expire unconfirmed appointments | Appointment expired | whenever expired, offer the slot to the waitlist | |
| 16 | Patient, delegate, practitioner, practice manager | Reschedule appointment | Appointment rescheduled | whenever rescheduled, notify; offer the old slot to the waitlist | Free slots, the appointment |
| 17 | Patient (until 24 h before), delegate, practitioner (with a reason), practice manager | Cancel appointment | Appointment cancelled | whenever cancelled, notify; offer the slot to the waitlist; analytics counts it | My appointments, the day of a calendar |
| 18 | Practitioner, delegate, practice manager | Complete appointment | Appointment completed | analytics counts it | The day of a calendar |
| 19 | Practitioner, delegate, practice manager | Mark no-show | Appointment marked no-show | analytics counts it | The day of a calendar |
| 20 | Patient | Join waitlist (calendar, day, appointment type) | Waitlist joined | | A full day |
| 21 | System (policy of 15, 16, 17) | Offer freed slot | Slot offered (to the first waiter it suits, held until a deadline) | whenever Slot offered, notify the waiter | Waiters of the day, in order |
| 22 | Patient (the waiter) | Accept offer | Offer accepted, then Appointment booked | | The offer |
| 23 | Time (every minute) | Expire offers | Offer expired | whenever Offer expired, offer the slot to the next waiter | |
| 24 | Time (every 15 minutes) | Send due reminders | Reminder sent (once per appointment and start) | | Appointments starting in 24 h |
| 25 | System (policy of 13, 14, 16, 17, 21) | Send notification | Notification sent, or Notification failed | | Contact of the person |
| 26 | Time (every night) | Verify occupancy (built, then removed after delivery: occupancy is measured when it is read, see `slices/M1.md`, note of M1.37) | Occupancy verified | | |
| 27 | Practice manager, practitioner | (reads) | | | Occupancy, cancellations, no-shows per calendar and day |
| 28 | Support | (reads on behalf of a user) | | every look is recorded | What the user sees |
| 29 | Platform admin | (reads) | | | Who did what, who was refused what |

## External systems

| System | Used for | Direction | What happens when it is down |
|---|---|---|---|
| Keycloak | sign-in, the identity and the role of a person | inbound (tokens) | nobody signs in; nothing is lost |
| Mail provider | confirmations, reminders, notices | outbound | the notification is retried, then set aside and reported; the appointment is not affected |
| Error tracker (Sentry protocol) | unexpected failures | outbound | failures are still logged |
| Trace backend (OTLP) | traces | outbound | nothing else is affected |

## Rules and examples

The examples are on a calendar of a practice in Paris, open 09:00 to 12:00 and 14:00 to 18:00,
offering a consultation of 30 minutes on a grid of 30 minutes, with what a calendar is born
with: a notice of 2 hours, a horizon of 90 days, a limit of 3. Times are on the wall clock of
the practice; Monday 2 March 2026 and Tuesday 10 March 2026 are ordinary days.

| Rule | Accepted | Refused |
|---|---|---|
| Opening hours are wall-clock hours of the practice's time zone; a day of 23 or 25 hours keeps them. | Open 09:00 to 18:00: on Sunday 29 March 2026, the day the clock goes forward, and on Sunday 25 October 2026, the day it goes back, a consultation at 09:00 and one at 17:30 are taken. | The same two days, a consultation at 08:30 (before the opening) or at 18:00 (at the closing): refused. |
| A slot starts on the grid of its appointment type, lasts its duration, and lies inside one opening range of that day. | A consultation at 11:30 on 2 March, ending at 12:00; an act of 150 minutes on a grid of 30 at 14:00, ending at 16:30. | A consultation at 09:10, between two steps of the grid; the act of 150 minutes at 11:00, which would run over the lunch break; a consultation at 12:00 or at 08:30. |
| An exception replaces the weekly hours of its day: closed, or other ranges. | Tuesday 3 March opened by an exception from 20:00 to 21:00: a consultation at 20:00 is taken. | That Tuesday at 09:00, a weekly hour the exception replaced: refused. Monday 2 March closed by an exception: 09:00 refused. |
| A time off closes everything it covers, exceptional openings included. | A time off on 2 March from 09:15 to 10:00: a consultation at 10:00 is taken. | The same time off: a consultation at 09:00 (it would end at 09:30, inside it) or at 09:30: refused, even on a day an exception opened. |
| A buffer after an appointment is part of the time it holds on the calendar. | An act of 45 minutes with a buffer of 15 booked at 09:15 holds the calendar until 10:15: a consultation at 10:30 is taken. An act of 30 minutes with a buffer of 20 at 11:30 ends at the closing and is taken, its buffer running to 12:20. | With the act of 09:15 held, a consultation at 10:00 starts in its buffer: refused. |
| An appointment never overlaps another active appointment of the same calendar, nor a time off, nor leaves the opening hours. Two bookings of one slot at the same instant: exactly one wins. | 09:00 on 2 March is free: taken. 09:00 held on the calendar of another practitioner does not stand in the way. | 09:00 already held by an active appointment of this calendar: refused. Two patients ask for 09:00 at the same instant: one gets it, the other is told the time is taken. |
| Booking window: not before the minimum notice of the calendar, not after its maximum horizon. | Booked on 2 March at 07:00 for 09:00 the same day: exactly the 2 hours of notice. | Booked on 2 March at 07:30 for 09:00 (1 hour 30 of notice); booked on 1 November 2025 for 2 March 2026 (beyond the 90 days of horizon). |
| A patient holds at most N future active appointments with the same practitioner (N belongs to the calendar; 3 by default). | On 2 March a patient holds 10 and 17 March with the practitioner and books 24 March: the third. An appointment already completed, cancelled or past, or one with another practitioner, does not count. | Holding 10, 17 and 24 March with the practitioner, the patient asks for 31 March: refused. |
| An appointment type that needs a confirmation gives a requested appointment, which holds its slot and expires when not confirmed in time. | Requested on 20 February at 09:00, confirmed by the patient on 21 February at 08:00: booked. | Not confirmed by 21 February at 09:00, 24 hours after the request: it expires at that time, its slot is free again and offered to the waitlist; a confirmation at 10:00 is refused. |
| Rescheduling moves the hold: never two slots, never none. | An appointment of 10 March at 09:00 moved to 14:00: 09:00 is free as soon as 14:00 is held, and the patient's limit counts it once. | Moved to 10:00, which another appointment holds: refused, and the appointment stays at 09:00. |
| A cancellation records who (the patient or the practice) and the reason; the practice always gives one. | The patient cancels without a word; the practitioner cancels with "practitioner ill". | The practice cancels with no reason, or with spaces only: refused, the appointment stays as it was. |
| A patient cancels or reschedules until 24 hours before the start. | An appointment of 10 March at 09:00, cancelled or moved by its patient on 9 March at 09:00, exactly 24 hours before. | The same patient on 9 March at 09:01: refused; the practice can still cancel at any time, with a reason. |
| Completed and no-show are said after the start only. A cancelled, expired, completed or no-show appointment does not change any more. | The appointment of 10 March at 09:00 marked completed at 09:30, or no-show at 09:20. | Marked completed at 08:50, before its start: refused. A cancelled appointment moved, cancelled again or marked completed: refused. |
| The waitlist of a calendar and a day is served in arrival order; an offer is held 30 minutes for one waiter, then goes to the next; a waiter is served once. | Tuesday 10 March is full. A joins on 2 March at 08:00, B at 08:10. On 9 March at 11:00 the 09:00 of 10 March is cancelled: it is held for A until 11:30; A does not take it: at 11:30 it is held for B until 12:00. A waiter for an act of 60 minutes is passed over for that 30-minute time. | A joins 10 March again, for another appointment type: refused, A already waits. Once offered a time, A is not offered the next one. A time freed at 07:30 for 09:00 the same day is offered to nobody: it is inside the 2 hours of notice. |
| One reminder per appointment and start: a rescheduled appointment is reminded again for its new start. | The appointment of 10 March at 09:00 is reminded once, from 9 March at 09:00 (the reminders go out every 15 minutes). Moved to 12 March at 14:00 after its reminder, it is reminded again from 11 March at 14:00. | A second reminder for 10 March at 09:00: not sent. An appointment cancelled before its reminder: no reminder. |
| A delegation covers the calendars of one practitioner in one practice, for one assistant of that practice; it ends at its date, on revocation, or when either leaves the practice. | A practitioner grants an assistant of the practice a delegation until 31 March 2026: the assistant books, moves and cancels on that practitioner's calendars. | The assistant books on the calendar of another practitioner of the practice: refused. From 31 March (looked at every 5 minutes), after a revocation, or as soon as one of the two leaves the practice: refused. A delegation to a person who is not an assistant of the practice, one ending in the past, or a second active one for the same pair: refused. |
| A delegate changes availability only when the delegation says so. | An assistant whose delegation includes availability adds a time off to the practitioner's calendar. | An assistant whose delegation does not include it sets the opening hours: refused; they still book, move and cancel. |
| A practice manager manages every calendar of their practice and nothing of another. | The manager of practice P cancels, with a reason, an appointment on any calendar of P, and reads the agenda of P. | The same manager reads the agenda of practice Q, or books on one of its calendars: refused. |
| In a shared view, a patient sees a taken slot as busy, without the name. | A patient looking at the day of 10 March sees that 09:00 is busy. | The name of the patient who holds 09:00: never shown to another patient. |
| Support reads on behalf of a user, never writes, and every look is recorded. | Support looks at the appointments of a patient on their behalf; the look is recorded, with who and when. | Support, on behalf of that patient, cancels an appointment: refused, and the refusal is recorded. |

## Lifecycles

| Thing | States, in order | Ends when |
|---|---|---|
| Appointment | requested (its type needs a confirmation) or booked; a requested one becomes booked when its patient confirms it; either can be moved | cancelled, while requested or booked; expired, when requested and not confirmed within 24 hours; completed or no-show, after its start. None of the four changes any more |
| Offer of a freed slot | held for one waiter, who leaves the waitlist with it | taken by the waiter (the appointment is booked), or expired after 30 minutes (at the start of the slot, if that comes first), and then the slot is offered to the next waiter |
| Wait on a waitlist | waiting, in arrival order, for one calendar and one day | a freed slot is offered to the waiter; the needs say nothing of leaving a waitlist, nor of a day that has passed |
| Delegation | active | its end date is reached, it is revoked, or the practitioner or the assistant leaves the practice |
| Membership of a practice | member, with one role | removed by a manager; the last manager of a practice cannot be removed |
| Reminder | planned 24 hours before the start, sent | sent once; withdrawn when its appointment is cancelled or expires before it; planned again for a new start |
| Notification | sent, or failed: tried three times, then set aside and reported | sent; it does not change after |

## What the system must hold

| Question | Answer of the owner |
|---|---|
| Who sees what | a patient sees their own appointments, and in the day of a calendar a taken time as busy without the name; a practitioner sees their calendars and what is booked on them; an assistant, the calendars of the practitioners who delegated to them; a practice manager, every calendar of their practice and nothing of another; the occupancy of a calendar is read by its practitioner and by the managers of its practice; what the staff writes about an appointment is never shown to its patient; support sees what a user sees, on their behalf |
| About persons | the name and the e-mail address of each person; the address their mail goes to; for each appointment, its patient, the note of the staff, the reason of a cancellation and the documents the practice attached, which are about health; for each patient in a practice, the appointments they missed or cancelled. A person may ask to be forgotten: their name and addresses are deleted, and their appointments no longer say who they were |
| Who did what | every action and every refusal, with who and when, including each look of support on behalf of a user; the platform reads it |
| Past states | an appointment shows its current state only; the attendance of a patient in a practice is kept as a history, each no-show and each cancellation in the order it happened |
| Several organisations | yes: each network of practices has its own data, which another network never reads nor changes; inside a network, the practices are kept apart by who belongs to which (decided after the discovery, ADR-0003) |
| Volumes | not stated in the needs |

## A day of

- Patient: in the morning they look at the free times of a practitioner's day and book a
  consultation for next Tuesday at 09:00; they cannot book sooner than two hours ahead, nor more
  than ninety days ahead, nor hold a fourth coming appointment with the same practitioner. A mail
  confirms it; when the kind of appointment asks for it, they confirm within a day or the time
  is given back. The day before, at the same hour, a reminder arrives. Until 24 hours before,
  they move or cancel it themselves; later, they call the practice. When the day they want is
  full, they join its waiting list, and when a time is freed they get a mail and have thirty
  minutes to take it.
- Practitioner: they set the hours of their calendars, morning and afternoon, close a day,
  open an evening, take a week off once the appointments in it are moved or cancelled, and
  describe the kinds of appointments they give, with their length, their step and the pause
  after them. During the day they follow their agenda and, once each appointment has started,
  say whether it took place or the patient did not come; they cancel when they must, and say why.
  They let an assistant run their calendars until a date, with or without the hours, and look
  at the occupancy, the cancellations and the absences of each day.
- Assistant: at the front desk, on the phone, they book, move and cancel on the calendars of the
  practitioners who delegated to them, and only those; for the practice, they may cancel at any
  time, with a reason. They change the hours or add a time off only when the delegation says so.
  When the delegation reaches its date, is withdrawn, or one of them leaves the practice, these
  calendars are no longer theirs.
- Practice manager: they add the practitioners, assistants and other managers of the practice
  and remove those who leave, never the last manager. They run every calendar of the practice
  as a practitioner would, and see nothing of another practice. They follow the occupancy, the
  cancellations and the no-shows of each calendar, day by day.

## Words with several meanings

| Word | Meaning for whom |
|---|---|
| Calendar | for a practitioner: the agenda they open to booking; for analytics: a line whose occupancy is measured |
| Patient | for scheduling: the person an appointment is for; for identity: a person like any other; for notification: a recipient |
| Practitioner | for identity: a member of a practice with that role; for scheduling: the owner of calendars |
| Slot | for a patient: a time they can book; for the waitlist: a time that was freed and is offered |
| Cancellation | for scheduling: an end of an appointment with a party and a reason; for analytics: a number per day |
| Member | for identity: a person with a role in a practice; scheduling only knows practitioners |

## Hot spots

- Does an organization group several practices? Not in the needs: the practice is the unit that is kept to itself. Product owner.
- May a patient reschedule inside the 24 hours? Taken as no, like cancelling. Product owner.
- Is the time off refused when appointments already exist in it? Taken as: refused, the practice cancels or moves them first. Practitioners.
- Does a no-show count against the patient's limit or block booking? Not asked. Product owner.
- Which channel for notifications beyond mail? Mail only for now. Product owner.
