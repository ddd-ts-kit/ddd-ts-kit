/**
 * A line that may declare a PascalCase name, in the extended expressions git grep reads on every
 * platform: what narrows the sources of a ref to the lines `declaredNames` then reads.
 */
export const DECLARING_LINE = '(class|interface|type|enum|function|const)[[:space:]]+[A-Z]';

/**
 * A declaration of a PascalCase name. `type Name` declares only where `=` or `<` follows on its
 * line, since the same words name a specifier of an import or of an export (`{ type Name }`), a
 * default import (`import type Name from`) and an import of a module (`import type Name = require`).
 */
const DECLARATION =
  /(?<![\w$])(?:(?:class|interface|enum|function|const)\s+|(?<!\bimport\s+)type\s+(?=[\w$]+[ \t]*[=<]))([A-Z][\w$]*)/g;

/**
 * The PascalCase names a source declares, a whole file or one of its lines alike. A name a
 * statement imports, or exports from another file, is declared where it comes from, never here.
 */
export function declaredNames(source: string): string[] {
  return [...source.matchAll(DECLARATION)].map(([, name = '']) => name);
}
