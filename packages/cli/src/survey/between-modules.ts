import path from 'node:path';
import { cyclesIn } from '../check/support/cycles-in';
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
  readonly from: Inside;
  readonly to: Inside;
  readonly by: SourceImport;
}

type Inside = Source & { readonly module: string };

/** The modules that need each other, and the imports of the model or the storage of another module. */
export function betweenModules(sources: readonly Source[]): SurveyFinding[] {
  const crossings = crossingsOf(sources.filter(isInModule));

  return [...cycles(crossings), ...reachingIn(crossings)];
}

function isInModule(source: Source): source is Inside {
  return source.module !== undefined;
}

function crossingsOf(sources: readonly Inside[]): Crossing[] {
  const byFile = new Map(sources.map((source) => [source.file, source]));

  return sources.flatMap((from) =>
    from.imports.flatMap((by) => {
      const to = by.target === undefined ? undefined : byFile.get(by.target);

      return to === undefined || to.module === from.module ? [] : [{ from, to, by }];
    }),
  );
}

/** The ways between modules: the imports from one to another. */
type WayTo = (from: string, to: string) => readonly Crossing[];

/** The cycles of modules: each pair, then the longer ones that hold no pair, the shortest first and a module in one alone. */
function cycles(crossings: readonly Crossing[]): SurveyFinding[] {
  const ways = waysOf(crossings);
  const wayTo: WayTo = (from, to) => ways.get(from)?.get(to) ?? [];
  const from = (module: string): string[] => [...(ways.get(module)?.keys() ?? [])];

  return [
    ...[...ways.keys()].flatMap((one) => from(one).flatMap((other) => pairOf(one, other, wayTo))),
    ...apart(cyclesIn([...ways.keys()], from).filter((cycle) => !holdsAPair(cycle, wayTo))).flatMap((cycle) =>
      longCycleOf(cycle, wayTo),
    ),
  ];
}

/** Two modules that import each other, reported at the side that imports the least. */
function pairOf(one: string, other: string, wayTo: WayTo): SurveyFinding[] {
  const there = wayTo(one, other);
  const back = wayTo(other, one);

  if (!isTheThinSide(there, back)) {
    return [];
  }

  const [first, second] = namesOf([one, other]);

  return closing(
    there,
    `${first} and ${second} need each other: ${plural(there.length)} from ${first} to ${second}, ${back.length} back`,
  );
}

function holdsAPair(cycle: readonly string[], wayTo: WayTo): boolean {
  return cycle.some((module, at) => wayTo(cycle[(at + 1) % cycle.length] ?? module, module).length > 0);
}

/** The cycles that share no module, the shortest first: modules tangled together would give one for each way around. */
function apart(cycles: readonly string[][]): string[][] {
  const taken = new Set<string>();

  return [...cycles]
    .sort((one, other) => one.length - other.length)
    .filter((cycle) => {
      const isApart = !cycle.some((module) => taken.has(module));

      cycle.forEach((module) => isApart && taken.add(module));

      return isApart;
    });
}

function longCycleOf(cycle: readonly string[], wayTo: WayTo): SurveyFinding[] {
  const [first = '', second = ''] = cycle;
  const names = namesOf(cycle);

  return closing(wayTo(first, second), `modules need each other in a cycle: ${[...names, names[0]].join(' -> ')}`);
}

/** How the modules of one finding are named: by their folder, by their whole path when two of them have the same. */
function namesOf(modules: readonly string[]): string[] {
  const folders = modules.map((module) => path.posix.basename(module));

  return new Set(folders).size === modules.length ? folders : [...modules];
}

/** The imports between modules, by the module they leave then by the one they reach. */
function waysOf(crossings: readonly Crossing[]): Map<string, Map<string, Crossing[]>> {
  const ways = new Map<string, Map<string, Crossing[]>>();

  for (const crossing of crossings) {
    const from = ways.get(crossing.from.module) ?? new Map<string, Crossing[]>();

    ways.set(crossing.from.module, from);
    from.set(crossing.to.module, [...(from.get(crossing.to.module) ?? []), crossing]);
  }

  return ways;
}

/** Whether this side of a pair is the one to report: the lesser, the first by name when they are equal. */
function isTheThinSide(there: readonly Crossing[], back: readonly Crossing[]): boolean {
  const [first] = there;

  if (first === undefined || back.length === 0) {
    return false;
  }

  return there.length === back.length ? first.from.module < first.to.module : there.length < back.length;
}

/** The finding of a cycle, at the first of the imports that close it. */
function closing(imports: readonly Crossing[], message: string): SurveyFinding[] {
  return imports
    .slice(0, 1)
    .map(({ from, by }) => ({ rule: 'context/no-cycle', file: from.file, line: by.line, message }));
}

function reachingIn(crossings: readonly Crossing[]): SurveyFinding[] {
  return crossings
    .filter(({ from, to }) => !COMPOSES.test(from.file) && isInner(to))
    .map(({ from, to, by }) => ({
      rule: 'context/published-language-only',
      file: from.file,
      line: by.line,
      message: `${namesOf([from.module, to.module]).join(' imports the inside of ')}: ${to.file}`,
    }));
}

function isInner({ file, module, role }: Inside): boolean {
  const isLayer = role === 'domain' || role === 'infrastructure';

  return MODEL_FILE.test(file) || (isLayer && !EVENT.test(file.slice(module.length + 1)));
}

function plural(count: number): string {
  return `${count} import${count === 1 ? '' : 's'}`;
}
