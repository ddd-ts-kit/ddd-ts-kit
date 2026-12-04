/**
 * The lines of a text, each with its own line end, so that a last line without one differs from
 * the same line with one, and a `\r\n` from a `\n`: nothing of the text is read as something else.
 */
export function linesOf(text: string): string[] {
  return text.match(/[^\n]*\n|[^\n]+$/g) ?? [];
}
