import path from 'node:path';
import type { Source, SourceImport } from './source';
import type { SurveyFinding } from './survey-finding';

/** The file of a Nest module and the entry of a folder compose: what they import couples no model. */
const COMPOSES = /(?:\.module|(?:^|\/)index)\.ts$/;
/** The file of an aggregate, an entity or its storage, by the suffix projects give it. */
const MODEL_FILE = /[.-](?:entity|aggregate|repository)\.ts$|(?:Entity|Aggregate|Repository)\.ts$/;
/** An event is what a module says to the others. */
const EVENT = /(?:^|\/)events?\/|[.-]event\.ts$|Event\.ts$/;

/** An import by which a module reaches a file of another one. */
interface Crossing {
  readonly from: Source;
  readonly to: Source;
  readonly by: SourceImport;
}

/** The modules that need each other, and the imports of the model or the storage of another module. */
export function betweenModules(sources: readonly Source[]): SurveyFinding[] {
  const crossings = crossingsOf(sources);

  return [...mutual(crossings), ...reachingIn(crossings)];
}

function crossingsOf(sources: readonly Source[]): Crossing[] {
  const byFile = new Map(sources.map((source) => [source.file, source]));

  return sources
    .filter(({ file, module }) => module !== undefined && !COMPOSES.test(file))
    .flatMap((from) =>
      from.imports.flatMap((by) => {
        const to = by.target === undefined ? undefined : byFile.get(by.target);

        return to?.module === undefined || to.module === from.module ? [] : [{ from, to, by }];
      }),
    );
}

/** Each pair of modules that import each other, once, at the first import of the side that imports the least. */
function mutual(crossings: readonly Crossing[]): SurveyFinding[] {
  return crossings.filter(opens(crossings)).flatMap((first) => {
    const there = crossings.filter((other) => goes(other, first.from, first.to));
    const back = crossings.filter((other) => goes(other, first.to, first.from));

    if (back.length === 0 || !isTheThinSide(there, back)) {
      return [];
    }

    const [one, other] = [nameOf(first.from), nameOf(first.to)];

    return [
      {
        rule: 'context/no-cycle' as const,
        file: first.from.file,
        line: first.by.line,
        message: `${one} and ${other} need each other: ${plural(there.length)} from ${one} to ${other}, ${back.length} back`,
      },
    ];
  });
}

/** Whether a crossing is the first one between its two modules in its direction. */
function opens(crossings: readonly Crossing[]): (crossing: Crossing) => boolean {
  const firsts = new Map([...crossings].reverse().map((crossing) => [directionOf(crossing), crossing]));

  return (crossing) => firsts.get(directionOf(crossing)) === crossing;
}

function directionOf({ from, to }: Crossing): string {
  return `${from.module} ${to.module}`;
}

function goes(crossing: Crossing, from: Source, to: Source): boolean {
  return crossing.from.module === from.module && crossing.to.module === to.module;
}

function isTheThinSide(there: readonly Crossing[], back: readonly Crossing[]): boolean {
  return there.length === back.length
    ? String(there[0]?.from.module) < String(back[0]?.from.module)
    : there.length < back.length;
}

function reachingIn(crossings: readonly Crossing[]): SurveyFinding[] {
  return crossings
    .filter(({ to }) => isInside(to))
    .map(({ from, to, by }) => ({
      rule: 'context/published-language-only',
      file: from.file,
      line: by.line,
      message: `${nameOf(from)} imports the inside of ${nameOf(to)}: ${to.file}`,
    }));
}

function isInside({ file, role }: Source): boolean {
  return (role === 'domain' || role === 'infrastructure' || MODEL_FILE.test(file)) && !EVENT.test(file);
}

function nameOf({ module = '' }: Source): string {
  return path.posix.basename(module);
}

function plural(count: number): string {
  return `${count} import${count === 1 ? '' : 's'}`;
}
