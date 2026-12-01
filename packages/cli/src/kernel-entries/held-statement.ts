import { LINE_WIDTH } from '../layout';
import type { FromStatement } from './from-statement';

/** How a statement is written: what a new one takes from the statement it follows. */
interface Style {
  readonly keyword: FromStatement['keyword'];
  readonly typeOnly: boolean;
  readonly quote: string;
  readonly endsWithSemicolon: boolean;
}

/**
 * One statement of a file that takes names from an entry of the kernel, as the move leaves it:
 * the names it keeps and receives, and the entry it names. Rule of the model: a statement the
 * move cannot write again without losing something (a comment inside it, a default or a
 * namespace binding, code on its lines) only ever changes the entry it names.
 */
export class HeldStatement {
  private readonly initial: readonly string[];
  private names: string[];
  private entry: string;
  private renamed = false;

  private constructor(
    private readonly style: Style,
    statement: Pick<FromStatement, 'specifier' | 'named'>,
    /** Its text in the file, undefined for a statement the move adds. */
    private readonly original: string | undefined,
    /** Whether the move may write it again, names and layout. */
    readonly rewritable: boolean,
  ) {
    this.initial = statement.named;
    this.names = [...statement.named];
    this.entry = statement.specifier;
  }

  static read(statement: FromStatement, original: string, standsAlone: boolean): HeldStatement {
    const rewritable = standsAlone && statement.whole.length === 0 && !statement.holdsComment;

    return new HeldStatement(statement, statement, original, rewritable);
  }

  /** A new statement of `specifier`, written as this one is: same keyword, same quote, type-only when this one is. */
  sibling(specifier: string): HeldStatement {
    return new HeldStatement(this.style, { specifier, named: [] }, undefined, true);
  }

  get specifier(): string {
    return this.entry;
  }

  get keyword(): Style['keyword'] {
    return this.style.keyword;
  }

  get typeOnly(): boolean {
    return this.style.typeOnly;
  }

  get bindings(): readonly string[] {
    return this.names;
  }

  /** Whether it may receive a binding: a statement written `import type` takes types alone. */
  takes(binding: string, from: HeldStatement): boolean {
    const isType = from.typeOnly || binding.startsWith('type ');

    return this.rewritable && this.keyword === from.keyword && (isType || !this.typeOnly);
  }

  /** Receives a binding another statement gives up, once: a name it binds as a type and is given as a value becomes the value. */
  receive(binding: string, from: HeldStatement): void {
    const bare = binding.replace(/^type /, '');
    const isType = from.typeOnly || binding.startsWith('type ');
    const written = isType && !this.typeOnly ? `type ${bare}` : bare;
    const held = this.names.findIndex((name) => localOf(name) === localOf(bare));

    if (held === -1) {
      this.names.push(written);
    } else if (!isType) {
      this.names[held] = bare;
    }
  }

  giveUp(binding: string): void {
    this.names = this.names.filter((name) => name !== binding);
  }

  /** Names another entry, its names and its layout untouched. */
  name(specifier: string): void {
    this.entry = specifier;
    this.renamed = true;
  }

  /** Its text after the move: undefined once it holds no name. */
  written(): string | undefined {
    if (this.original !== undefined && this.names.join() === this.initial.join()) {
      return this.renamed ? this.respecified(this.original) : this.original;
    }

    return this.names.length === 0 ? undefined : this.fitted();
  }

  private respecified(original: string): string {
    const { quote } = this.style;
    const at = original.lastIndexOf(quote, original.lastIndexOf(quote) - 1);

    return `${original.slice(0, at)}${quote}${this.entry}${quote}${original.slice(original.lastIndexOf(quote) + 1)}`;
  }

  private fitted(): string {
    const { keyword, typeOnly, quote, endsWithSemicolon } = this.style;
    const opening = `${keyword} ${typeOnly ? 'type ' : ''}{`;
    const closing = `} from ${quote}${this.entry}${quote}${endsWithSemicolon ? ';' : ''}`;
    const line = `${opening} ${this.names.join(', ')} ${closing}`;

    return line.length <= LINE_WIDTH || this.names.length === 1
      ? line
      : [opening, ...this.names.map((name) => `  ${name},`), closing].join('\n');
  }
}

/** The name a binding gives in its file: its last word. */
function localOf(binding: string): string {
  return binding.split(/\s+/).at(-1) ?? '';
}
