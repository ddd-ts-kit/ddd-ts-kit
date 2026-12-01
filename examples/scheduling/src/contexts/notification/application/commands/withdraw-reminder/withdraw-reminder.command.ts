import { AuthorizedCommand, type Actor } from '@ddd-ts-kit/kernel/application';
import { Requires } from '@ddd-ts-kit/kernel/declarations';
import { notificationPermissions } from '@/contexts/notification/notification.permissions';

@Requires(notificationPermissions['reminder.withdraw'], { resource: () => ({ type: 'context', id: 'notification' }) })
export class WithdrawReminderCommand extends AuthorizedCommand<void> {
  constructor(
    actor: Actor,
    readonly appointmentId: string,
  ) {
    super(actor);
  }
}
