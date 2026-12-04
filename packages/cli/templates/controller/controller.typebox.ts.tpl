{{#if route.declaresSchema}}
import Type from 'typebox';
{{/if}}
import { {{route.httpImports}} } from '@ddd-ts-kit/http';
import type { {{route.busType}} } from '@ddd-ts-kit/kernel/application';
{{#if route.usesInfer}}
import type { Infer } from '@ddd-ts-kit/validation';
{{/if}}
{{#if route.declaresSchema}}
import { typeboxSchema } from '@ddd-ts-kit/validation/typebox';
{{/if}}
{{route.imports}}

{{#if route.hasParams}}
const params = typeboxSchema(Type.Object({ {{route.typeboxParams}} }));

{{/if}}
{{#if route.hasBody}}
{{#if route.writesBody}}
{{route.bodyDeclaration}}

{{/if}}
{{#unless route.writesBody}}
const body = typeboxSchema(
  Type.Object({
    // TODO(domain): declare the fields the client sends for "{{name.words}}", with shape constraints only (types, formats, lengths); business rules stay in the domain.
  }),
);

{{/unless}}
{{/if}}
{{#if route.ownAccepted}}
const accepted = typeboxSchema(Type.Object({ id: Type.String() }));

{{/if}}
{{#if route.isQuery}}
const answer = typeboxSchema(
  Type.Object({
    // TODO(domain): declare the fields of {{name.pascal}}Result that are part of the public contract.
  }),
);

{{/if}}
@Controller({
  {{route.access}}
  method: '{{route.method}}',
  path: '{{route.groupPath}}',
  summary: '{{name.title}}',
  {{#if route.hasTypedParams}}
  params,
  {{/if}}
  {{#if route.hasBody}}
  body,
  {{/if}}
  {{#if route.returnsId}}
  response: { status: {{route.status}}, description: 'Done; the body carries the identifier.', body: {{route.acceptedBody}} },
  {{/if}}
  {{#if route.returnsNothing}}
  response: { status: {{route.status}}, description: 'Done.' },
  {{/if}}
  {{#if route.isQuery}}
  response: { status: {{route.status}}, description: 'The answer.', body: answer },
  {{/if}}
  // TODO(domain): list the codes of the refusals "{{name.words}}" can raise, as their factories set them, so that they appear in the contract with their status (`errors/known-code`).
  errors: [],
})
export class {{name.pascal}}Controller {
  constructor({{route.constructorParams}}) {}

  {{#if route.isQuery}}
  async handle({{route.requestParam}}): Promise<{{route.answerType}}> {
    {{#unless route.mapper}}
    {{#unless route.readsMessage}}
    // TODO(domain): build the query from `request` (params, query string); the actor is already there.
    {{/unless}}
    {{/unless}}
    {{#if route.serializer}}
    return this.serializer.serialize(await this.{{route.bus}}.execute({{route.message}}));
    {{/if}}
    {{#unless route.serializer}}
    // TODO(domain): map the answer of the query to the public fields.
    await this.{{route.bus}}.execute({{route.message}});

    return {};
    {{/unless}}
  }
  {{/if}}
  {{#if route.returnsId}}
  async handle({{route.requestParam}}): Promise<{{route.acceptedType}}> {
    {{#unless route.mapper}}
    {{#unless route.readsMessage}}
    // TODO(domain): build the command from `request` (body, params); the actor is already there.
    {{/unless}}
    {{/unless}}
    const id = await this.{{route.bus}}.execute({{route.message}});

    return { id };
  }
  {{/if}}
  {{#if route.returnsNothing}}
  async handle({{route.requestParam}}): Promise<void> {
    {{#unless route.mapper}}
    {{#unless route.readsMessage}}
    // TODO(domain): build the command from `request` (body, params); the actor is already there.
    {{/unless}}
    {{/unless}}
    await this.{{route.bus}}.execute({{route.message}});
  }
  {{/if}}
}
