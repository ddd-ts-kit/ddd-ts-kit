import { closingBracket } from '../../check/text/closing-bracket';
import { escapeRegExp } from '../../check/text/escape-reg-exp';
import type { Places } from './places';
import type { ProjectSource } from './project-source';

const VALUE_OBJECT = /(?<![\w$.])extends\s+ValueObject\s*<\s*(\{|[\w$]+)/g;

/** What the props of a value object no longer hold, as a type writes it. */
const NOT_A_VALUE = /(?<![\w$.])(?:Readonly)?(?:Map|Set)\s*<|(?<![\w$.])unknown(?![\w$])/g;

/**
 * Each `Map`, `Set` or `unknown` in the props of a value object: the type written between the
 * angle brackets of `extends ValueObject<..>`, or the one of that name its file declares. Props
 * declared in another file are not read.
 */
export const valueObjectProps: Places = ({ sources }) =>
  sources.filter((source) => source.text.includes('ValueObject<')).flatMap((source) => propsOf(source));

function propsOf(source: ProjectSource): string[] {
  return [...source.code.matchAll(VALUE_OBJECT)].flatMap((match) => {
    const named = match[1] ?? '';
    const open = named === '{' ? match.index + match[0].length - 1 : declarationOf(source.code, named);
    const close = open === undefined ? undefined : closingBracket(source.code, open);

    return open === undefined || close === undefined
      ? []
      : [...source.code.slice(open, close).matchAll(NOT_A_VALUE)].map(({ index }) => source.at(open + index));
  });
}

/** Where the type or the interface of this name opens its braces in the file; undefined when it declares none. */
function declarationOf(code: string, name: string): number | undefined {
  const declared = new RegExp(
    `(?<![\\w$.])(?:type\\s+${escapeRegExp(name)}\\s*=\\s*(?:Readonly\\s*<\\s*)?|interface\\s+${escapeRegExp(name)}\\s*)\\{`,
  ).exec(code);

  return declared === null ? undefined : declared.index + declared[0].length - 1;
}
