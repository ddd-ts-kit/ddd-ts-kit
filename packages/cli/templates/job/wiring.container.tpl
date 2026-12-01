@@imports
import { CommandBus } from '@ddd-ts-kit/kernel/application';
import { {{name.pascal}}Job } from '{{alias.context}}/application/scheduling/{{name.kebab}}.job{{alias.ext}}';
@@registrations
builder.job('{{job.name}}', {{job.scheduled}}).handledBy({{name.pascal}}Job, [CommandBus]);
