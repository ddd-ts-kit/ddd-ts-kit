/**
 * A declaration of a PascalCase name: a declaring word, then the name (a generator keeps its star
 * between the two: `function* Name`). The same words do not declare everywhere. After a dot the
 * word is a property (`schema.enum`), whatever opens the next line. `const` after `<` or a comma
 * is the modifier of a type parameter (`<const T>`), and after `as` an assertion. `type Name`
 * declares only where `=` or `<` follows, since the same words name a specifier of an import or
 * of an export (`{ type Name }`), a default import (`import type Name from`) and an import of a
 * module (`import type Name = require`).
 */
const DECLARATION =
  /(?<![\w$.])(?:(?:class|interface|enum|function)\s+|function\s*\*\s*|(?<![<,]\s*|\bas\s+)const\s+|(?<!\bimport\s+)type\s+(?=[\w$]+\s*[=<]))([A-Z][\w$]*)/g;

/**
 * The PascalCase names a source declares, read in its code with comments and strings blanked
 * (`Scan.code`): what a text only writes is no declaration. A name a statement imports, or exports
 * from another file, is declared where it comes from, never here.
 */
export function declaredNames(code: string): string[] {
  return [...code.matchAll(DECLARATION)].map(([, name = '']) => name);
}
