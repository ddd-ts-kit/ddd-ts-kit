import { RULE_DESCRIPTIONS } from '@ddd-ts-kit/architecture';
import { kernelNames, type NamedImport } from '../event-sourcing/kernel-names';
import type { Finding } from '../model/finding';
import type { FileRule } from '../model/rule';
import type { SourceFile } from '../model/source-file';
import { callArguments } from '../text/call-arguments';
import type { ListPart } from '../text/list-part';

const APPENDING = new Set(['EventStore', 'EventSourcedRepository']);
const DECLARED = /(?<![\w$.])@Projection\s*\(/;
const DECLARED_CALLS = new RegExp(DECLARED.source, 'g');

const FIX =
  'A projection reads events and writes its read model through the port of its read model, nothing else: a fact worth keeping is decided by a command, which a policy or a handler of domain events sends.';

export const eventSourcingProjectionNeverAppends: FileRule = {
  id: 'event-sourcing/projection-never-appends',
  description: RULE_DESCRIPTIONS['event-sourcing/projection-never-appends'],
  severity: 'error',
  doc: {
    why: "A projection turns facts into a read model; it is replayed from position zero whenever its read model is rebuilt. A projection that appends to a stream would append again at every rebuild, and makes the read side decide facts. Judged: production files of application/projections/ and any file declaring a class with @Projection; naming EventStore of @ddd-ts-kit/kernel/application or EventSourcedRepository of @ddd-ts-kit/kernel/event-sourcing is reported, and so is anything imported from domain/repositories/ in a projection declared @Projection(name, { feed: 'event-store' }). A projection fed by the dispatcher keeps the imports it had before event sourcing.",
    bad: `// application/projections/attendance-history.projection.ts
@Projection('scheduling.attendance-history', { feed: 'event-store' })
export class AttendanceHistoryProjection {
  constructor(private readonly history: AttendanceHistory, private readonly records: AttendanceRecordRepository) {}
}`,
    good: `// application/projections/attendance-history.projection.ts
@Projection('scheduling.attendance-history', { feed: 'event-store' })
export class AttendanceHistoryProjection {
  constructor(private readonly history: AttendanceHistory) {}
}`,
  },
  scope: 'file',
  judge(file) {
    return isProjection(file) ? appending(file) : [];
  },
};

function isProjection(file: SourceFile): boolean {
  const { location } = file;

  if (location.area !== 'context' || file.isTest) {
    return false;
  }

  return (location.layer === 'application' && location.inside[0] === 'projections') || DECLARED.test(file.scan.code);
}

function appending(file: SourceFile): Finding[] {
  const repositories = isStoreFed(file) ? repositoriesOf(file) : [];

  return [...kernelNames(file, APPENDING), ...repositories].map(({ name, line }) => ({
    line,
    message: `The projection names ${name}: it could append to a stream.`,
    fix: FIX,
  }));
}

/** Declared `@Projection(name, { feed: 'event-store' })`: replayed from position zero at every rebuild. */
function isStoreFed(file: SourceFile): boolean {
  const { code } = file.scan;

  return [...code.matchAll(DECLARED_CALLS)].some((match) => {
    const options = callArguments(code, match.index + match[0].length - 1)[1];

    return options !== undefined && feedsFromStore(file, options);
  });
}

function feedsFromStore({ scan }: SourceFile, options: ListPart): boolean {
  const end = options.start + options.code.length;

  return scan.strings.some(
    (literal) =>
      literal.start >= options.start &&
      literal.end <= end &&
      literal.value === 'event-store' &&
      /\bfeed\s*:\s*$/.test(scan.code.slice(options.start, literal.start)),
  );
}

function repositoriesOf(file: SourceFile): NamedImport[] {
  return file.imports.flatMap(({ target, names, line }) =>
    target.kind === 'file' &&
    target.location.area === 'context' &&
    target.location.layer === 'domain' &&
    target.location.inside[0] === 'repositories'
      ? names.map((name) => ({ name, line }))
      : [],
  );
}
