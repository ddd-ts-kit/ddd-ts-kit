import { scan, type Scan } from '../check/scan/scan';
import { closingBracket } from '../check/text/closing-bracket';
import { entryOfKernelName } from './entry-of-kernel-name';
import { KERNEL_ROOT } from './kernel-root';

type Literal = Scan['strings'][number];

/**
 * A source with each `declare module '@ddd-ts-kit/kernel'` naming the entry that exports the
 * interfaces it extends (`SessionExtensions`, `LogFields`: the application entry). A block that
 * extends interfaces of two entries, or one the kernel does not export, is left as it is.
 */
export function withAugmentationsInTheirEntry(text: string): string {
  const { code, strings } = scan(text);

  return strings
    .filter(
      (literal) =>
        literal.value === KERNEL_ROOT && /(?<![\w$.])declare\s+module\s*$/.test(code.slice(0, literal.start)),
    )
    .reduceRight((source, literal) => inItsEntry(source, literal, entryOf(code, literal)), text);
}

function inItsEntry(text: string, { start, end }: Literal, entry: string | undefined): string {
  const quote = text.charAt(start);

  return entry === undefined ? text : `${text.slice(0, start)}${quote}${entry}${quote}${text.slice(end)}`;
}

/** The one entry that exports every interface the block after a literal extends. */
function entryOf(code: string, literal: Literal): string | undefined {
  const open = code.indexOf('{', literal.end);
  const close = open === -1 ? undefined : closingBracket(code, open);

  const extended = [...code.slice(open, close).matchAll(/(?<![\w$.])interface\s+([\w$]+)/g)].map(
    ([, name = '']) => name,
  );

  const entries = new Set(extended.map(entryOfKernelName));
  const [entry] = entries;

  return entries.size === 1 ? entry : undefined;
}
