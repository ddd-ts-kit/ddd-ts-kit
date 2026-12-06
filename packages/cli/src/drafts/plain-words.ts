/**
 * A name of a draft as two cells that mean it compare: case, backticks, bold, the words between
 * parentheses and a final full stop aside. `Add member (practitioner, assistant)` reads `add member`.
 */
export function plainWords(text: string): string {
  return text
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[`*]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.$/, '')
    .toLowerCase();
}
