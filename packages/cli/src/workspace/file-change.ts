/** What a plan would do to one file: the text it holds on disk and the one it would hold, undefined where there is no file. */
export interface FileChange {
  readonly file: string;
  readonly before: string | undefined;
  readonly after: string | undefined;
}
