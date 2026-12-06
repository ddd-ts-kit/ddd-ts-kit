/** The ids that more than one of the rows carries, each once, in the order of their second row. */
export function idsGivenTwice(rows: ReadonlyArray<{ readonly id: string }>): string[] {
  return [...new Set(rows.map((row) => row.id).filter((id, index, ids) => ids.indexOf(id) !== index))];
}
