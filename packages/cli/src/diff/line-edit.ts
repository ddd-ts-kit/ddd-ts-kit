/** One line of a text set against another: held by both (` `), by the first alone (`-`) or by the second alone (`+`). */
export interface LineEdit {
  readonly kind: ' ' | '-' | '+';
  /** The line with the line end it has in its text: `\n`, `\r\n`, or none for a last line that ends without one. */
  readonly line: string;
}
