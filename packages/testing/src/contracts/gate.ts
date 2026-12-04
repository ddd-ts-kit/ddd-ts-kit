/** A promise that resolves when `open` is called: what orders the steps of two units of work. */
export function gate(): { readonly opened: Promise<void>; open(): void } {
  // The executor of a promise runs at once: the gate has its opening before anybody holds it.
  const openings: (() => void)[] = [];

  const opened = new Promise<void>((resolve) => {
    openings.push(resolve);
  });

  return { opened, open: () => openings.forEach((opening) => opening()) };
}
