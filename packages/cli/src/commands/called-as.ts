/** How a command line asks for a command: `check`, or `check --baseline` for a mode. */
export function calledAs({
  name,
  mode,
}: {
  readonly name: string;
  readonly mode?: { readonly chosenBy: string } | undefined;
}): string {
  return mode === undefined ? name : `${name} --${mode.chosenBy}`;
}
