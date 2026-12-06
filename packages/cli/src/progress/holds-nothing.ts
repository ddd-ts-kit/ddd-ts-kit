/** Whether a text of the plan holds nothing but titles and blank lines once its rows moved: its file goes. */
export function holdsNothing(text: string): boolean {
  return text.split('\n').every((line) => line.trim() === '' || /^#\s/.test(line));
}
