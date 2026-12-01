import { lineOf } from '../source-text/line-of';
import { entryOfKernelName } from './entry-of-kernel-name';
import type { FromStatement } from './from-statement';
import { HeldStatement } from './held-statement';
import { importedName } from './imported-name';
import { KERNEL_ENTRY_NAMES } from './kernel-entry-names';
import type { MovedNames } from './moved-names';
import type { NameMove } from './name-move';
import { readFromStatements } from './read-from-statements';

/** A binding that leaves the statement that holds it, for the entry that exports its name. */
interface Leaving {
  readonly binding: string;
  readonly to: string;
}

/** A statement of the file where it was read, and the statements the move adds after it. */
interface Place {
  readonly source: FromStatement;
  readonly held: HeldStatement;
  readonly added: HeldStatement[];
}

/**
 * A source with each name of the kernel taken from the entry that exports it, in its imports and
 * its re-exports of names: a statement whose names all go to one entry names that entry, its
 * layout kept; otherwise each name joins the statement of its entry the file already holds, or a
 * new one after the statement it leaves. A source that needs nothing comes back as it is.
 */
export function namesFromTheirEntries(text: string): MovedNames {
  return new Move(text).done();
}

class Move {
  private readonly places: Place[];
  private readonly moved: NameMove[] = [];
  private readonly manual: string[] = [];

  constructor(private readonly text: string) {
    this.places = readFromStatements(text)
      .filter(({ specifier }) => Object.hasOwn(KERNEL_ENTRY_NAMES, specifier))
      .map((source) => ({
        source,
        held: HeldStatement.read(source, this.written(source), this.standsAlone(source)),
        added: [],
      }));
  }

  done(): MovedNames {
    this.places.forEach((place) => this.settle(place));

    const text = this.places.reduceRight((moved, place) => this.rewritten(moved, place), this.text);

    return { text, moved: this.moved, manual: this.manual };
  }

  private settle(place: Place): void {
    const leaving = this.leaving(place);
    const entries = new Set(leaving.map(({ to }) => to));
    const [entry] = entries;
    const leavesWhole = entry !== undefined && entries.size === 1 && leaving.length === place.source.named.length;

    if (leavesWhole && (!place.held.rewritable || !this.hasTwinFor(leaving, place.held))) {
      place.held.name(entry);
    } else if (place.held.rewritable) {
      leaving.forEach((one) => this.rehome(one, place));
    } else if (leaving.length > 0) {
      this.manual.push(
        `${this.at(place.source)} names of several entries of the kernel in a statement the command does not write again: name each from its entry.`,
      );

      return;
    }

    this.moved.push(...leaving.map(({ binding, to }) => ({ name: importedName(binding), to })));
  }

  /** The bindings of a statement the entry it names does not export; a name the kernel does not export is said, and stays. */
  private leaving({ source }: Place): Leaving[] {
    return source.named.flatMap((binding) => {
      const to = entryOfKernelName(importedName(binding));

      if (to === undefined) {
        this.manual.push(`${this.at(source)} ${importedName(binding)} is not a name the kernel exports.`);
      }

      return to === undefined || to === source.specifier ? [] : [{ binding, to }];
    });
  }

  /** Whether the file already holds a statement written as this one for the entry its names go to: they join it. */
  private hasTwinFor(leaving: readonly Leaving[], from: HeldStatement): boolean {
    return leaving.some(({ binding, to }) => this.homesOf(binding, to, from).some((held) => isWrittenAs(held, from)));
  }

  private rehome({ binding, to }: Leaving, place: Place): void {
    const homes = this.homesOf(binding, to, place.held);
    const home = homes.find((held) => isWrittenAs(held, place.held)) ?? homes[0] ?? this.addedAfter(place, to);

    place.held.giveUp(binding);
    home.receive(binding, place.held);
  }

  /** The statements of an entry that take a binding another statement gives up. */
  private homesOf(binding: string, to: string, from: HeldStatement): HeldStatement[] {
    return this.places
      .flatMap(({ held, added }) => [held, ...added])
      .filter((held) => held !== from && held.specifier === to && held.takes(binding, from));
  }

  private addedAfter(place: Place, to: string): HeldStatement {
    const added = place.held.sibling(to);

    place.added.push(added);

    return added;
  }

  private rewritten(text: string, { source, held, added }: Place): string {
    const { start, indent } = lineOf(text, source.start);
    const statements = [held, ...added].flatMap((statement) => statement.written() ?? []);

    if (statements.length === 0) {
      return `${text.slice(0, start)}${text.slice(lineOf(text, source.end).end + 1)}`;
    }

    const written = statements.join('\n').replaceAll('\n', `\n${indent}`);

    return `${text.slice(0, source.start)}${written}${text.slice(source.end)}`;
  }

  private written({ start, end }: FromStatement): string {
    return this.text.slice(start, end);
  }

  /** Whether the lines of a statement hold it and nothing else. */
  private standsAlone(statement: FromStatement): boolean {
    const first = lineOf(this.text, statement.start);
    const last = lineOf(this.text, statement.end);

    return this.text.slice(first.start, last.end).trim() === this.written(statement);
  }

  private at({ start }: FromStatement): string {
    return `line ${this.text.slice(0, start).split('\n').length}:`;
  }
}

function isWrittenAs(one: HeldStatement, other: HeldStatement): boolean {
  return one.typeOnly === other.typeOnly;
}
