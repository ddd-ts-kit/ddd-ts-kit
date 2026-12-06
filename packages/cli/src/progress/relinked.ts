import path from 'node:path';

/** A Markdown link whose target is a path relative to its file: no scheme, no anchor alone, no root. */
const RELATIVE_LINK = /\]\((?![a-z][a-z0-9+.-]*:|#|\/)([^)\s#]+)(#[^)\s]*)?\)/gi;

/** Where a line of a file of the plan goes: from its file to another, beside the files moved `along` with it. */
export interface LineMove {
  readonly from: string;
  readonly to: string;
  /** The files moved with it, by their path before, each to its path after. */
  readonly along?: ReadonlyMap<string, string>;
}

/**
 * A line of a file at `from` as it reads once moved to `to`, both from the root of the project:
 * each relative link written again to lead to the same file, or to where `along` moves it (a
 * translation moved with its original). A line without one is kept as it is.
 */
export function relinked(line: string, { from, to, along = new Map() }: LineMove): string {
  const [source, target] = [path.posix.dirname(from), path.posix.dirname(to)];

  if (source === target) {
    return line;
  }

  return line.replace(RELATIVE_LINK, (_, link: string, anchor: string | undefined) => {
    const linked = path.posix.join(source, link);
    const moved = path.posix.relative(target, along.get(linked) ?? linked);

    return `](${moved}${anchor ?? ''})`;
  });
}
