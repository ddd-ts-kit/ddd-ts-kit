import { ERASED_PERSONAL_DATA } from '../../domain/erased-personal-data';
import type { PersonalDataRecord } from '../../application/personal-data/personal-data-record';
import { personalDataValueOf } from '../../application/personal-data/personal-data-value-of';
import type { PersonalFields } from '../../application/personal-data/personal-fields';
import type { FileStorage } from '../../application/ports/file-storage';
import type { PersonalDataErasure } from '../../application/ports/personal-data-erasure';
import type { PersonalDataExport } from '../../application/ports/personal-data-export';
import type { PersonalDataRetention } from '../../application/ports/personal-data-retention';
import { expiredBefore } from '../../application/personal-data/expired-before';

export interface InMemoryPersonalDataOptions {
  /** Where the files the declaration names live: deleted by an erasure. Left out, their columns are emptied alone. */
  readonly files?: FileStorage;
}

/**
 * The reference implementation of an erasure and of an export over one declaration of personal
 * fields: the rows of one table, held in memory. What every adapter of a persistence package does
 * on its rows, this does on a list, and both pass `personalDataErasureContract` and
 * `personalDataExportContract` of `@ddd-ts-kit/testing`. For tests, and for a context whose copy
 * lives in memory.
 */
export class InMemoryPersonalData<R extends object>
  implements PersonalDataErasure, PersonalDataExport, PersonalDataRetention
{
  private rows: R[] = [];

  constructor(
    readonly name: string,
    private readonly declaration: PersonalFields<R>,
    private readonly options: InMemoryPersonalDataOptions = {},
  ) {}

  /** What the table holds, as a repository or a projection would have written it. */
  insert(...rows: readonly R[]): void {
    this.rows.push(...rows);
  }

  all(): readonly R[] {
    return [...this.rows];
  }

  async erase(subject: string): Promise<number> {
    return this.eraseRows((row) => this.isAbout(row, subject));
  }

  /** The rows whose retention ended before `now`, erased as the declaration says; nothing without a retention, nor for a row whose date is empty. */
  async purgeExpired(now: Date): Promise<number> {
    const { retention } = this.declaration;

    if (retention === undefined) {
      return 0;
    }

    const before = expiredBefore(retention, now).getTime();

    return this.eraseRows((row) => {
      const start = instantOf(columnOf(row, retention.after));

      return start !== undefined && start < before;
    });
  }

  async exportOf(subject: string): Promise<readonly PersonalDataRecord[]> {
    const { fields, files } = this.declaration;

    return this.rows
      .filter((row) => this.isAbout(row, subject))
      .map((row) => ({
        source: this.name,
        values: Object.fromEntries(
          [...fields, ...files].map((field) => [field, personalDataValueOf(columnOf(row, field))]),
        ),
      }));
  }

  private async eraseRows(selected: (row: R) => boolean): Promise<number> {
    const reached = this.rows.filter((row) => selected(row) && !this.isErased(row));

    for (const row of reached) {
      await this.deleteFilesOf(row);
    }

    this.rows =
      this.declaration.erasure === 'row'
        ? this.rows.filter((row) => !reached.includes(row))
        : this.rows.map((row) => (reached.includes(row) ? this.pseudonymised(row) : row));

    return reached.length;
  }

  private isAbout(row: R, subject: string): boolean {
    return columnOf(row, this.declaration.subject) === subject;
  }

  /** Pseudonymised already: every personal field reads erased or nothing, and no file is left. */
  private isErased(row: R): boolean {
    const { fields, files } = this.declaration;

    return (
      fields.every((field) => columnOf(row, field) === ERASED_PERSONAL_DATA || columnOf(row, field) === null) &&
      files.every((file) => columnOf(row, file) === null)
    );
  }

  private async deleteFilesOf(row: R): Promise<void> {
    for (const column of this.declaration.files) {
      const key = columnOf(row, column);

      if (typeof key === 'string' && this.options.files !== undefined) {
        await this.options.files.delete(key);
      }
    }
  }

  private pseudonymised(row: R): R {
    const { fields, files } = this.declaration;

    const erased: [string, unknown][] = [
      ...fields.map((field): [string, unknown] => [
        field,
        typeof row[field] === 'string' ? ERASED_PERSONAL_DATA : null,
      ]),
      ...files.map((file): [string, unknown] => [file, null]),
    ];

    return { ...row, ...Object.fromEntries(erased) };
  }
}

/** The value of one column of a row, whatever the type of the row: read, never asserted. */
function columnOf(row: object, column: string): unknown {
  const value: unknown = Reflect.get(row, column);

  return value;
}

/** A date column as a store gives it back: a date, or its ISO text. */
function instantOf(value: unknown): number | undefined {
  const time = value instanceof Date ? value.getTime() : typeof value === 'string' ? Date.parse(value) : Number.NaN;

  return Number.isNaN(time) ? undefined : time;
}
