import type { Clock } from '@ddd-ts-kit/kernel/application';
{{#if style.declared}}
import { CommandHandler } from '@ddd-ts-kit/kernel/declarations';
{{/if}}
{{#unless style.declared}}
import type { CommandHandler } from '@ddd-ts-kit/kernel/application';
{{/unless}}
import { Account } from '{{alias.context}}/domain/aggregates/account.aggregate{{alias.ext}}';
{{#unless refusals.named}}
import { AccountError } from '{{alias.context}}/domain/errors/account.error{{alias.ext}}';
{{/unless}}
{{#if refusals.named}}
import { EmailNotVerified } from '{{alias.context}}/domain/errors/email-not-verified.error{{alias.ext}}';
{{/if}}
import type { AccountRepository } from '{{alias.context}}/domain/repositories/account.repository{{alias.ext}}';
import { DisplayName } from '{{alias.context}}/domain/value-objects/display-name.vo{{alias.ext}}';
import { EmailAddress } from '{{alias.context}}/domain/value-objects/email-address.vo{{alias.ext}}';
{{#if style.declared}}
import { ProvisionAccountCommand } from '{{alias.context}}/application/commands/provision-account/provision-account.command{{alias.ext}}';
{{/if}}
{{#unless style.declared}}
import type { ProvisionAccountCommand } from '{{alias.context}}/application/commands/provision-account/provision-account.command{{alias.ext}}';
{{/unless}}

{{#if style.declared}}
@CommandHandler(ProvisionAccountCommand)
{{/if}}
export class ProvisionAccountHandler implements CommandHandler<ProvisionAccountCommand> {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly clock: Clock,
  ) {}

  /**
   * The actor is the person the provider authenticated: their subject names the account, at the
   * first sign-in as at the next ones. The address must be one the provider verified, since the
   * invitations of the organisations are answered by whoever holds it.
   */
  async execute({ actor, profile }: ProvisionAccountCommand): Promise<string> {
    if (!profile.emailVerified) {
{{#if refusals.named}}
      throw EmailNotVerified.forAccount(actor.id);
{{/if}}
{{#unless refusals.named}}
      throw AccountError.emailNotVerified(actor.id);
{{/unless}}
    }

    const current = { email: EmailAddress.create(profile.email), displayName: DisplayName.create(profile.displayName) };
    const known = await this.accountRepository.findById(actor.id);

    if (known === undefined) {
      await this.accountRepository.save(Account.provision(actor.id, current, this.clock.now()));

      return actor.id;
    }

    known.refreshProfile(current);
    await this.accountRepository.save(known);

    return known.id;
  }
}
