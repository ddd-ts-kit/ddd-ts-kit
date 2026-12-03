/** Whether a version of the kit (`0.115.0`) came after another, read as major, minor and patch. */
export function newerThan(version: string, other: string): boolean {
  const [one, two] = [partsOf(version), partsOf(other)];
  const differing = one.findIndex((part, index) => part !== two[index]);

  return differing !== -1 && (one[differing] ?? 0) > (two[differing] ?? 0);
}

function partsOf(version: string): number[] {
  return version.replace(/^v/, '').split('.', 3).map(Number);
}
