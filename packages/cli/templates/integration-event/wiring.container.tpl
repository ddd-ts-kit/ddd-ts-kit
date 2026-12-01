@@imports
import { DomainEventDispatcher, IdGenerator, IntegrationEventPublisher } from '@ddd-ts-kit/kernel/application';
import { {{publisher.pascal}}Publisher } from '{{alias.context}}/application/integration/publishers/{{publisher.kebab}}.publisher{{alias.ext}}';
import { {{event.pascal}} } from '{{alias.context}}/domain/events/{{event.kebab}}.event{{alias.ext}}';
@@registrations
builder.bind({{publisher.pascal}}Publisher).toClass({{publisher.pascal}}Publisher, [IntegrationEventPublisher, IdGenerator]).as('domain-event-handler');
@@start
resolve(DomainEventDispatcher).on({{event.reference}}, async (event) => {
  if (event instanceof {{event.pascal}}) {
    await resolve({{publisher.pascal}}Publisher).handle(event);
  }
});
