/**
 * A declaration of a PascalCase name. `type Name` declares only where `=` or `<` follows, since
 * the same words name a specifier of an import or of an export (`{ type Name }`), a default import
 * (`import type Name from`) and an import of a module (`import type Name = require`).
 */
const DECLARATION =
  /(?<![\w$])(?:(?:class|interface|enum|function|const)\s+|(?<!\bimport\s+)type\s+(?=[\w$]+\s*[=<]))([A-Z][\w$]*)/g;

/**
 * The PascalCase names a source declares, read in its code with comments and strings blanked
 * (`Scan.code`): what a text only writes is no declaration. A name a statement imports, or exports
 * from another file, is declared where it comes from, never here.
 */
export function declaredNames(code: string): string[] {
  return [...code.matchAll(DECLARATION)].map(([, name = '']) => name);
}
