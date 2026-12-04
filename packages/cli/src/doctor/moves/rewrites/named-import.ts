import { scan } from '../../../check/scan/scan';
import { HeldStatement } from '../../../kernel-entries/held-statement';
import { ImportStatements, type ImportStatement } from '../../../source-text';
import { lineOf } from '../../../source-text/line-of';

/** A function of the kit a rewrite calls, and the entry that exports it: what a source it writes must import. */
export class NamedImport {
  constructor(
    readonly name: string,
    readonly from: string,
  ) {}

  /**
   * Whether a source may call the name as its entry exports it: it imports it from there as a
   * value, or names it nowhere in its code. A source that gives the name to something of its own
   * cannot, and a rewrite that needs it leaves that source as it is.
   */
  fits(text: string): boolean {
    const named = new RegExp(`(?<![\\w$.])${this.name}(?![\\w$])`);

    return this.isBoundBy(ImportStatements.of(text).all) || !named.test(scan(text).code);
  }

  /**
   * A source that imports the name: unchanged when it does already, else the name joins the
   * import of its entry the source holds, or a new statement written as the last import follows
   * it; a source without imports opens with it, set apart by a blank line.
   */
  importedBy(text: string): string {
    const statements = ImportStatements.of(text).all;
    const last = statements.at(-1);

    if (this.isBoundBy(statements)) {
      return text;
    }

    return (
      this.joined(text, statements) ??
      ImportStatements.of(text).with(`${this.statementAfter(last)}${last === undefined ? '\n' : ''}`)
    );
  }

  private isBoundBy(statements: readonly ImportStatement[]): boolean {
    return statements.some(
      ({ specifier, typeOnly, named }) => specifier === this.from && !typeOnly && named.includes(this.name),
    );
  }

  /** The source with the name added to the statement that already takes values from the entry, when it holds one that may be written again. */
  private joined(text: string, statements: readonly ImportStatement[]): string | undefined {
    for (const statement of statements) {
      const original = text.slice(statement.start, statement.end);
      const held = HeldStatement.read({ ...statement, keyword: 'import' }, original, standsAlone(text, statement));

      if (statement.specifier === this.from && !statement.typeOnly && statement.named.length > 0 && held.rewritable) {
        held.receive(this.name, held);

        const written = (held.written() ?? original).replaceAll('\n', `\n${lineOf(text, statement.start).indent}`);

        return `${text.slice(0, statement.start)}${written}${text.slice(statement.end)}`;
      }
    }

    return undefined;
  }

  /** A new import of the name, with the quote and the semicolon of the import it follows. */
  private statementAfter(last: ImportStatement | undefined): string {
    const quote = last?.quote ?? "'";
    const semicolon = last === undefined || last.endsWithSemicolon ? ';' : '';

    return `import { ${this.name} } from ${quote}${this.from}${quote}${semicolon}`;
  }
}

/** Whether the lines of a statement hold it and nothing else. */
function standsAlone(text: string, statement: ImportStatement): boolean {
  const first = lineOf(text, statement.start);
  const last = lineOf(text, statement.end);

  return text.slice(first.start, last.end).trim() === text.slice(statement.start, statement.end);
}
