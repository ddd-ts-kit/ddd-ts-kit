import { AST_NODE_TYPES, type TSESLint, type TSESTree } from '@typescript-eslint/utils';
import { parserOf } from '../support/parse/parser-of';
import type { LintedFile } from '../project/linted-file';
import { defineRule } from '../support/rule/define-rule';
import type { DeclaredValue } from '../support/vocabularies/declared-value';
import { inOutsideRecord } from '../support/vocabularies/in-outside-record';
import { otherLanguageOf } from '../support/vocabularies/other-language-of';
import { projectVocabularies } from '../support/vocabularies/project-vocabularies';
import { typedByOtherLanguage } from '../support/vocabularies/typed-by-other-language';

type MessageId = 'raw' | 'rawBesideOtherLanguage';

/** The relationship schema of the access model declares its relations: like a published language, it names its values itself. */
const RELATIONSHIP_SCHEMA = /(?<![\w$.])defineSchema\s*\(/;
/** The properties of an object that name a column, a table or a schema (`{ name: 'note' }`). */
const NAME_PROPERTIES = new Set(['name', 'tableName', 'schema']);

export const languageDeclaredVocabulary = defineRule<MessageId>({
  id: 'language/declared-vocabulary',
  type: 'suggestion',
  recommended: 'error',
  messages: {
    raw: '"{{value}}" is a value of {{vocabularies}}. Write {{written}}, as a computed key `[..]:` for a key: the value is declared once, the editor completes it and a typo stops the build.',
    rawBesideOtherLanguage:
      '"{{value}}" is a value of {{vocabularies}}. Write {{written}}, as a computed key `[..]:` for a key, if it is the word of this context: the value is declared once, the editor completes it and a typo stops the build. If it is a word of another language this file reads ({{other}}), say so by its type and the compiler holds its spelling: type the table by it, `Record<TheirType, {{vocabulary}}>` for its keys or `Record<{{vocabulary}}, TheirType>` for its values (an annotation or `satisfies`), or write `\'{{value}}\' satisfies TheirType` in a comparison or a `case`.',
  },
  create({ context, file, sourceCode, report }) {
    if (file.config.stack.literals !== 'named' || !isJudged(file) || RELATIONSHIP_SCHEMA.test(sourceCode.text)) {
      return {};
    }

    const declared = projectVocabularies(file, parserOf(context));

    let read: Map<string, string> | undefined;
    const otherLanguage = (): Map<string, string> => (read ??= otherLanguageOf(file, sourceCode.ast));

    const judge = (node: TSESTree.Node, value: string): void => {
      const known = (declared.get(value) ?? []).filter((candidate) => isReadBy(file, candidate));

      if (
        known.length > 0 &&
        !known.some((at) => at.file === file.path) &&
        !isName(file, node) &&
        !isOtherLanguage(file, node, otherLanguage)
      ) {
        report(reportOf({ node, value, known }, otherLanguage()));
      }
    };

    return {
      Literal(node) {
        if (typeof node.value === 'string') {
          judge(node, node.value);
        }
      },
      TemplateLiteral(node) {
        const [only] = node.quasis;

        if (node.expressions.length === 0 && only !== undefined) {
          judge(node, only.value.cooked ?? only.value.raw);
        }
      },
    };
  },
});

/**
 * A word of another language is not the context's when its type says so (a key or a value of a
 * table typed by it, `satisfies`), and neither is a type of an outside record as it arrives.
 */
function isOtherLanguage(file: LintedFile, node: TSESTree.Node, otherLanguage: () => Map<string, string>): boolean {
  return typedByOtherLanguage(node, otherLanguage()) || inOutsideRecord(file, node);
}

/**
 * The report names the vocabulary; when the file reads another language, it also says how a word
 * of that language is written so that the compiler holds it, instead of the vocabulary of the context.
 */
function reportOf(
  { node, value, known }: { node: TSESTree.Node; value: string; known: readonly DeclaredValue[] },
  other: ReadonlyMap<string, string>,
): TSESLint.ReportDescriptor<MessageId> {
  const vocabularies = known.map(({ vocabulary, file: at }) => `${vocabulary} (${at})`).join(' and of ');
  const written = known.map((at) => at.written).join(' or ');

  if (other.size === 0) {
    return { node, messageId: 'raw', data: { value, vocabularies, written } };
  }

  const read = [...other].map(([name, place]) => `${name} of ${place}`).join(', ');
  const vocabulary = known[0]?.vocabulary ?? '';

  return { node, messageId: 'rawBesideOtherLanguage', data: { value, vocabularies, written, other: read, vocabulary } };
}

/** Sources only: a test sends the values a client sends; a published language names the values of its contract itself. */
function isJudged(file: LintedFile): boolean {
  const published = file.location.area === 'context' && file.location.layer === 'published-language';

  return !file.isTest && !published && file.path.startsWith(`${file.config.sourceRoot}/`);
}

/** A vocabulary of a context is the language of that context alone; the one of the platform is read there and by the route groups, where a guard names a role. */
function isReadBy(file: LintedFile, { readBy }: DeclaredValue): boolean {
  const { location } = file;

  if (readBy === 'everywhere') {
    return true;
  }

  if (readBy === 'platform') {
    return location.area !== 'context' || file.path.endsWith('.routes.ts');
  }

  return location.area === 'context' && location.context === readBy.context;
}

/** A literal that names a module or a place of the storage, not a value. */
function isName(file: LintedFile, node: TSESTree.Node): boolean {
  return isSpecifier(node) || isStorageName(file, node);
}

/** The specifier of an import or an export names a module, not a value. */
function isSpecifier(node: TSESTree.Node): boolean {
  const { parent } = node;

  return (
    parent?.type === AST_NODE_TYPES.ImportDeclaration ||
    parent?.type === AST_NODE_TYPES.ExportNamedDeclaration ||
    parent?.type === AST_NODE_TYPES.ExportAllDeclaration ||
    parent?.type === AST_NODE_TYPES.ImportExpression ||
    parent?.type === AST_NODE_TYPES.TSExternalModuleReference
  );
}

/**
 * In the persistence of a context, the name of a column, a table or a schema is a word of the
 * storage that may spell a value by chance (a column `note` next to a kind `note`): the
 * first argument of a call, or the value of `name`, `tableName` or `schema`. A stored value, the
 * argument of `.default(..)` or a value compared in a query, is still judged.
 */
function isStorageName(file: LintedFile, node: TSESTree.Node): boolean {
  const { location } = file;
  const { parent } = node;

  const persistence =
    location.area === 'context' && location.layer === 'infrastructure' && location.inside[0] === 'persistence';

  if (!persistence || parent === undefined) {
    return false;
  }

  if (parent.type === AST_NODE_TYPES.CallExpression) {
    return parent.arguments[0] === node && calleeName(parent.callee) !== 'default';
  }

  return (
    parent.type === AST_NODE_TYPES.Property &&
    parent.value === node &&
    parent.key.type === AST_NODE_TYPES.Identifier &&
    NAME_PROPERTIES.has(parent.key.name)
  );
}

function calleeName(callee: TSESTree.Expression): string | undefined {
  if (callee.type === AST_NODE_TYPES.Identifier) {
    return callee.name;
  }

  return callee.type === AST_NODE_TYPES.MemberExpression && callee.property.type === AST_NODE_TYPES.Identifier
    ? callee.property.name
    : undefined;
}
