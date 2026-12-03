import { scan, type Scan } from '../../check/scan/scan';

/** One TypeScript source of a project: its text, and its code with comments and strings blanked, read when first asked. */
export class ProjectSource {
  private scanned: Scan | undefined;

  constructor(
    readonly file: string,
    readonly text: string,
  ) {}

  get code(): string {
    return this.scan.code;
  }

  get strings(): Scan['strings'] {
    return this.scan.strings;
  }

  /** The place of an offset of the source, as an editor opens it. */
  at(offset: number): string {
    return `${this.file}:${this.scan.lineAt(offset)}`;
  }

  private get scan(): Scan {
    this.scanned ??= scan(this.text);

    return this.scanned;
  }
}
