/** `X.fr.md` beside `X.md`: a translation of a plan, never read as one. */
const TRANSLATION = /\.[a-z]{2}(?:-[A-Za-z]{2})?\.md$/;

/** Whether a name of a file in the folder of the plan or of its archive is the plan of a story: a translation or a README is not. */
export function isPlanName(name: string): boolean {
  return name.endsWith('.md') && !TRANSLATION.test(name) && name !== 'README.md';
}
