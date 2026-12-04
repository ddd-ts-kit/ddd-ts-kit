import { AuthorizedCommand, type Actor } from '@ddd-ts-kit/kernel/application';
import { Requires } from '@ddd-ts-kit/kernel/declarations';
import { identityPermissions } from '@/contexts/identity/identity.permissions';

@Requires(identityPermissions['practice.open'], { resource: () => ({ type: 'context', id: 'identity' }) })
export class OpenPracticeCommand extends AuthorizedCommand<string> {
  constructor(
    actor: Actor,
    readonly opening: { readonly name: string; readonly timeZone: string; readonly managerId: string },
  ) {
    super(actor);
  }
}
