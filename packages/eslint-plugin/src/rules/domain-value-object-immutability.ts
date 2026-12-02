import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';
import type { LintedFile } from '../project/linted-file';
import { className } from '../support/classes/class-name';
import { constructorOf } from '../support/classes/constructor-of';
import { enclosingMember } from '../support/classes/enclosing-member';
import { isCallable } from '../support/classes/is-callable';
import { isConstructor } from '../support/classes/is-constructor';
import { memberName } from '../support/classes/member-name';
import { defineRule, type Report } from '../support/rule/define-rule';
import { propertyName } from '../support/globals/property-name';
import { parameterName } from '../support/members/parameter-name';
import { parameterProperties } from '../support/members/parameter-properties';
import { startsAtThis } from '../support/members/starts-at-this';

const ARRAY_MUTATORS = new Set(['push', 'pop', 'shift', 'unshift', 'splice', 'sort', 'reverse', 'fill', 'copyWithin']);

type MessageId = 'mutableProperty' | 'setter' | 'mutation';

export const domainValueObjectImmutability = defineRule<MessageId>({
  id: 'domain/value-object-immutability',
  type: 'problem',
  recommended: 'error',
  messages: {
    mutableProperty:
      'The property {{name}} of the value object {{className}} is not readonly. Mark it readonly: a value object never changes, an operation returns a new instance.',
    setter:
      'The value object {{className}} has the setter {{name}}. Remove it and return a new {{className}} from a method named after the operation.',
    mutation:
      '{{className}} changes its own state ({{target}}). Return a new {{className}} built from the new values instead: a value object is immutable and compared by value.',
  },
  create({ file, sourceCode, report }) {
    if (!isValueObjectFile(file)) {
      return {};
    }

    const mutation = (node: TSESTree.Node, target: TSESTree.Node): void => {
      const site = enclosingMember(node);

      if (site === undefined || isConstructor(site.member) || !startsAtThis(target)) {
        return;
      }

      report({
        node,
        messageId: 'mutation',
        data: { className: className(site.body.parent), target: sourceCode.getText(target) },
      });
    };

    return {
      ClassBody: (body) => judgeMembers(body, report),
      AssignmentExpression: (node) => mutation(node, node.left),
      UpdateExpression: (node) => mutation(node, node.argument),
      CallExpression(node) {
        if (
          node.callee.type === AST_NODE_TYPES.MemberExpression &&
          ARRAY_MUTATORS.has(propertyName(node.callee) ?? '')
        ) {
          mutation(node, node.callee.object);
        }
      },
    };
  },
});

function isValueObjectFile(file: LintedFile): boolean {
  const { location } = file;

  return (
    location.area === 'context' && location.layer === 'domain' && !file.isTest && location.inside[0] === 'value-objects'
  );
}

function judgeMembers(body: TSESTree.ClassBody, report: Report<MessageId>): void {
  const owner = className(body.parent);

  for (const name of mutablePropertyNames(body)) {
    report({ node: name.node, messageId: 'mutableProperty', data: { className: owner, name: name.text } });
  }

  for (const member of body.body.filter(isSetter)) {
    report({ node: member.key, messageId: 'setter', data: { className: owner, name: memberName(member) ?? '' } });
  }
}

interface Named {
  readonly node: TSESTree.Node;
  readonly text: string;
}

function mutablePropertyNames(body: TSESTree.ClassBody): Named[] {
  const fields = body.body.filter(
    (member) => member.type === AST_NODE_TYPES.PropertyDefinition || member.type === AST_NODE_TYPES.AccessorProperty,
  );

  const writable = fields.filter((member) => !member.readonly && !member.declare && !isCallable(member));
  const parameters = parameterProperties(constructorOf(body)).filter((property) => !property.readonly);

  return [
    ...writable.map((member) => ({ node: member.key, text: memberName(member) ?? 'a computed key' })),
    ...parameters.map((property) => ({ node: property, text: parameterName(property) })),
  ];
}

function isSetter(member: TSESTree.ClassElement): member is TSESTree.MethodDefinition {
  return member.type === AST_NODE_TYPES.MethodDefinition && member.kind === 'set';
}
