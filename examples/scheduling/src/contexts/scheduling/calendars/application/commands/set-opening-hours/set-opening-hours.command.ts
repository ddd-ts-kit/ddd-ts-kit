import { AuthorizedCommand, type Actor } from '@ddd-ts-kit/kernel/application';
import { Requires } from '@ddd-ts-kit/kernel/declarations';
import { schedulingPermissions } from '@/contexts/scheduling/scheduling.permissions';
import type { Weekday } from '@/contexts/scheduling/calendars/domain/vocabularies/weekday.vocabulary';

@Requires(schedulingPermissions['calendar.set-opening-hours'], {
  resource: (command: SetOpeningHoursCommand) => ({ type: 'calendar', id: command.calendarId }),
})
export class SetOpeningHoursCommand extends AuthorizedCommand<string> {
  constructor(
    actor: Actor,
    readonly calendarId: string,
    /** The ranges of the week, each on its weekday, as their two wall-clock times `HH:MM`. */
    readonly ranges: readonly { readonly weekday: Weekday; readonly start: string; readonly end: string }[],
    /** The version of the calendar the change was made on (`If-Match`): refused when the calendar changed since. */
    readonly expectedVersion?: number,
  ) {
    super(actor);
  }
}
