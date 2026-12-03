import { beforeAll, describe, expect, it } from 'vitest';
import { loadProject } from '../src/check/project/load-project';
import { indexAtRef } from '../src/citations/index-at-ref';
import { indexOfProject } from '../src/citations/index-of-project';
import type { NameIndex } from '../src/citations/name-index';
import { projectWith } from './rules-support';
import { git } from './support/git';

const SERVICES = 'src/contexts/billing/domain/services';
const DECLARING = `${SERVICES}/quote-basis.service.ts`;
const IMPORTING = `${SERVICES}/quote-total.service.ts`;

const DECLARING_TEXT = `export type DeclaredQuote = { readonly total: number };
export type QuotePage<T> = readonly T[];
type QuoteDraft
  = DeclaredQuote;
export interface QuoteReader {}
export abstract class QuoteBasisService {}
export enum QuoteState {}
export function QuoteOf(): void {}
export function* QuoteSteps(): Generator<number> {}
export function *QuoteStages(): Generator<number> {}
export const QUOTE_LIMIT = 3;
`;

const TEXT_ONLY = `${SERVICES}/quote-notes.service.ts`;
const NOTES = `${SERVICES}/quote-notes.md`;
const AMBIENT = `${SERVICES}/quote-ambient.d.ts`;

const TEXT_ONLY_TEXT = `// class LineCommentQuote
/*
 * interface BlockCommentQuote {}
 */
/** A quote: enum DocCommentQuote. */
export const quoteNote = 'class StringQuote';
export const quoteTemplate = \`
  type TemplateQuote = string;
  function TemplateQuoteOf(): void {}
\`;
`;

const KEYWORDS = `${SERVICES}/quote-keywords.service.ts`;

const KEYWORDS_TEXT = `export function quotePick<const PickedQuote>(quote: PickedQuote): PickedQuote {
  return quote;
}
export class QuoteBox<Held, const BoxedQuote extends string> {
  keep<
    const KeptQuote,
  >(quote: KeptQuote): KeptQuote {
    return quote;
  }
}
export const quoteArrow = <const ArrowQuote extends string>(quote: ArrowQuote): ArrowQuote => quote;
export type QuoteKinds = keyof typeof QuoteCatalog | typeof QuoteDefaults;
const kinds = ['fixed', 'hourly'] as const
QuoteRegistry.add(kinds)
const allowed = schema.enum
QuoteValidator.check(allowed)
const built = quote.class
QuoteFactory.build(built)
`;

const IMPORTING_TEXT = `import { type InlineQuote, quoteOf } from '@pricing/quotes';
import type { TypeOnlyQuote } from '@pricing/quotes';
import type DefaultQuote from '@pricing/quotes/default';
import type RequiredQuote = require('@pricing/quotes/required');
import {
  type SpreadQuote,
  type SpreadSource as AliasedQuote,
} from '@pricing/quotes';
export { type ReexportedQuote } from '@pricing/quotes';
export type { TypeOnlyReexportedQuote } from '@pricing/quotes';

export class QuoteTotalService {}
`;

const DECLARED = [
  'DeclaredQuote',
  'QuotePage',
  'QuoteDraft',
  'QuoteReader',
  'QuoteBasisService',
  'QuoteState',
  'QuoteOf',
  'QuoteSteps',
  'QuoteStages',
  'QUOTE_LIMIT',
  'QuoteTotalService',
  'QuoteBox',
  'QuoteKinds',
];

const ONLY_AFTER_A_KEYWORD = [
  'PickedQuote',
  'BoxedQuote',
  'KeptQuote',
  'ArrowQuote',
  'QuoteCatalog',
  'QuoteDefaults',
  'QuoteRegistry',
  'QuoteValidator',
  'QuoteFactory',
];

const NAMED_IN_TEXT = [
  'LineCommentQuote',
  'BlockCommentQuote',
  'DocCommentQuote',
  'StringQuote',
  'TemplateQuote',
  'TemplateQuoteOf',
];

const IMPORTED = [
  'InlineQuote',
  'TypeOnlyQuote',
  'DefaultQuote',
  'RequiredQuote',
  'SpreadQuote',
  'SpreadSource',
  'AliasedQuote',
  'ReexportedQuote',
  'TypeOnlyReexportedQuote',
];

let workingTree: NameIndex;
let atRef: NameIndex;

beforeAll(() => {
  const root = projectWith({
    [DECLARING]: DECLARING_TEXT,
    [IMPORTING]: IMPORTING_TEXT,
    [TEXT_ONLY]: TEXT_ONLY_TEXT,
    [KEYWORDS]: KEYWORDS_TEXT,
    [NOTES]: 'class NotesQuote {}\n',
    [AMBIENT]: 'export declare class AmbientQuote {}\n',
  });

  git(root, 'init', '--quiet', '--initial-branch', 'main');
  git(root, 'add', '--all');
  git(root, 'commit', '--quiet', '--message', 'feat(billing): quote a total');

  workingTree = indexOfProject(loadProject(root));
  atRef = indexAtRef(root, 'main', 'src');
});

describe.each([
  ['the working tree', (): NameIndex => workingTree],
  ['a ref', (): NameIndex => atRef],
])('the names the code has, read from %s', (_, index) => {
  it('has each name a source declares, with the file that declares it', () => {
    expect(DECLARED.filter((name) => !index().names.has(name))).toEqual([]);
    expect(index().names.get('DeclaredQuote')).toEqual([DECLARING]);
    expect(index().names.get('QuoteTotalService')).toEqual([IMPORTING]);
  });

  it('has no name a source only imports or exports again, whatever the form of the statement', () => {
    expect(IMPORTED.filter((name) => index().names.has(name))).toEqual([]);
  });

  it('has no name that follows a declaring word where it declares nothing: a const type parameter, a property, as const', () => {
    expect(ONLY_AFTER_A_KEYWORD.filter((name) => index().names.has(name))).toEqual([]);
  });

  it('has no name a comment, a string or a template only writes, on one line or on several', () => {
    expect(NAMED_IN_TEXT.filter((name) => index().names.has(name))).toEqual([]);
  });

  it('has no name of a file that is not a source the checker reads', () => {
    expect(['NotesQuote', 'AmbientQuote'].filter((name) => index().names.has(name))).toEqual([]);
  });
});

describe('the names the code has', () => {
  it('are the same read from the working tree and from a ref of the same code', () => {
    expect([...atRef.names].sort()).toEqual([...workingTree.names].sort());
  });
});
