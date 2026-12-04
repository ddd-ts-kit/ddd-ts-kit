import { systemActor, undecided, type CommandBus } from '@ddd-ts-kit/kernel/application';
import { IntegrationEventHandler } from '@ddd-ts-kit/kernel/declarations';
import { {{upstream.definition}}, type {{upstream.eventType}} } from '{{alias.contexts}}/{{upstream.kebab}}/published-language{{alias.index}}';

@IntegrationEventHandler({{upstream.definition}}, { consumer: '{{context.kebab}}.{{name.kebab}}' })
export class {{name.pascal}}IntegrationHandler {
  static readonly eventType = {{upstream.typeRead}};

  readonly actor = systemActor('{{context.kebab}}.{{name.kebab}}');

  constructor(private readonly commands: CommandBus) {}

  async handle(event: {{upstream.eventType}}): Promise<void> {
    // TODO(domain): translate `event.payload` (the language of {{upstream.kebab}}) into a command of {{context.kebab}}, built with `this.actor` (nobody is calling: the handler acts as a system actor the authorization model has to grant), and execute it with `this.commands.execute(...)`; delivery is at least once, so the command has to be safe to repeat. Until it is written, the delivery of the event fails.
    throw undecided('what {{context.kebab}} does when {{upstream.kebab}} publishes {{upstream.eventName}}');
  }
}
