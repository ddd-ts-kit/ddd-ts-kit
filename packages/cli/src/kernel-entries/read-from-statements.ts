import { scan, type Scan } from '../check/scan/scan';
import { ImportStatements } from '../source-text';
import type { FromStatement } from './from-statement';

const KEYWORD = /(?<![\w$.])export(?![\w$])/g;

/** What stands between `export` and the specifier of a re-export of names: `type`, the braces and `from`. */
const CLAUSE = /^(\s+type)?\s*\{([^{}]*)\}\s*from\s*$/;

/**
 * The statements of a source that take names from a module, in the order it writes them: its
 * imports and its re-exports of names, read in its code. `export * from` names nothing and is
 * not one of them.
 */
export function readFromStatements(text: string): FromStatement[] {
  const imports = ImportStatements.of(text).all.map(
    (statement): FromStatement => ({ ...statement, keyword: 'import' }),
  );

  return [...imports, ...reExports(text, scan(text))].sort((one, other) => one.start - other.start);
}

function reExports(text: string, { code, strings }: Pick<Scan, 'code' | 'strings'>): FromStatement[] {
  return [...code.matchAll(KEYWORD)].flatMap(({ index: start }) => {
    const literal = strings.find((candidate) => candidate.start > start);
    const clause = literal === undefined ? null : CLAUSE.exec(code.slice(start + 'export'.length, literal.start));

    if (literal === undefined || clause === null) {
      return [];
    }

    const semicolon = /^[ \t]*;/.exec(code.slice(literal.end));
    const end = literal.end + (semicolon?.[0].length ?? 0);

    return [
      {
        keyword: 'export',
        start,
        end,
        specifier: literal.value,
        typeOnly: clause[1] !== undefined,
        whole: [],
        named: bindingsOf(clause[2] ?? ''),
        quote: text.charAt(literal.start),
        endsWithSemicolon: semicolon !== null,
        holdsComment: code.slice(start, literal.start) !== text.slice(start, literal.start),
      },
    ];
  });
}

function bindingsOf(braces: string): string[] {
  return braces
    .split(',')
    .map((binding) => binding.trim().replace(/\s+/g, ' '))
    .filter((binding) => binding !== '');
}
