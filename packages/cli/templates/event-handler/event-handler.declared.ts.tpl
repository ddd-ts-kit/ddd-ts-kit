{{#unless handler.afterCommit}}
import { undecided, type CommandBus } from '@ddd-ts-kit/kernel/application';
{{/unless}}
{{#if handler.afterCommit}}
import { undecided } from '@ddd-ts-kit/kernel/application';
{{/if}}
import { DomainEventHandler } from '@ddd-ts-kit/kernel/declarations';
import { {{event.pascal}} } from '{{alias.context}}/domain/events/{{event.kebab}}.event{{alias.ext}}';

@DomainEventHandler({{event.pascal}}{{#if handler.afterCommit}}, { phase: 'after-commit' }{{/if}})
export class {{handler.pascal}}EventHandler implements DomainEventHandler<{{event.pascal}}> {
{{#unless handler.afterCommit}}
  constructor(private readonly commands: CommandBus) {}

{{/unless}}
  async handle(event: {{event.pascal}}): Promise<void> {
{{#unless handler.afterCommit}}
    // TODO(domain): state the policy "when {{event.words}}, then ..." and carry it out by executing a command of this context, `await this.commands.execute(new ...Command(...))`. It runs at the end of the unit of work, before the commit: depend only on what the transaction covers; an effect outside the database belongs in the after-commit phase or, when it must not be lost, behind an integration event, where a reaction in another context goes too. Until it is written, a command that records the fact is refused.
{{/unless}}
{{#if handler.afterCommit}}
    // TODO(domain): state the effect "once {{event.words}} is committed, then ..." and carry it out through its port (receive the port in the constructor). It runs after the commit, at most once: a failure is reported and never fails the command, and a crash loses it, so what must not be lost goes through an integration event instead. It never saves an aggregate: a state change is a command sent through `CommandBus`. Until it is written, the failure of this handler is reported at each commit of the fact.
{{/if}}
    throw undecided('what follows "{{event.words}}"');
  }
}
