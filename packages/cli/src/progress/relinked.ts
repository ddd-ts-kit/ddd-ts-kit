import path from 'node:path';

/** A Markdown link whose target is a path relative to its file: no scheme, no anchor alone, no root. */
const RELATIVE_LINK = /\]\((?![a-z][a-z0-9+.-]*:|#|\/)([^)\s#]+)(#[^)\s]*)?\)/gi;

/**
 * A line of a file at `from` as it reads once moved to `to`, both from the root of the project:
 * each relative link written again to lead to the same file. A line without one is kept as it is.
 */
export function relinked(line: string, from: string, to: string): string {
  const [source, target] = [path.posix.dirname(from), path.posix.dirname(to)];

  if (source === target) {
    return line;
  }

  return line.replace(RELATIVE_LINK, (_, link: string, anchor: string | undefined) => {
    const moved = path.posix.relative(target, path.posix.join(source, link));

    return `](${moved}${anchor ?? ''})`;
  });
}
