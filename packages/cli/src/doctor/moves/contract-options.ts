import { escapeRegExp } from '../../check/text/escape-reg-exp';
import { callsOf } from './calls-of';
import type { Places } from './places';
import type { ProjectSource } from './project-source';

/** The options of each contract suite renamed after what they hand over: the name of before, then the one of today. */
const OPTIONS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  eventStoreUnitOfWorkContract: { createSubject: 'createStoreInUnitOfWork' },
  readModelStoreContract: { createTable: 'createTableInUnitOfWork' },
  cachePurgerContract: { createCache: 'createPurger' },
  personalDataErasureContract: { create: 'createErasure', createWithoutFiles: 'createErasureWithoutFiles' },
  personalDataExportContract: { create: 'createExport' },
  personalDataRetentionContract: { create: 'createRetention' },
  jobStoreContract: { unitOfWork: 'createUnitOfWork' },
  processStoreContract: { unitOfWork: 'createUnitOfWork', storeInTenant: 'createStoreInTenant' },
  readModelTablesContract: { unreachable: 'createUnreachableTable' },
  tenantIsolationContract: { recreate: 'createAggregateAgain' },
  authorizerContract: { create: 'createAuthorizer' },
  relationTupleStoreContract: { create: 'createStore' },
};

const TYPES: Readonly<Record<string, string>> = {
  EventStoreUnderContract: 'EventStoreInUnitOfWork',
  ReadModelStoreUnderContract: 'ReadModelTableInUnitOfWork',
  ReadModelRowsUnderContract: 'ReadModelTableUnderContract',
};

const TYPE = new RegExp(`(?<![\\w$.])(?:${Object.keys(TYPES).join('|')})(?![\\w$])`, 'g');

/**
 * Each call of a contract suite that still names an option as before, and each type of a subject
 * under its former name, with the name of today: the call of one suite reads `create` otherwise
 * than the call of another, so an option is read in the call that takes it, where a key stands.
 */
export const contractOptions: Places = ({ sources }) =>
  sources
    .filter((source) => source.text.includes('Contract'))
    .flatMap((source) => [...renamedOptions(source), ...renamedTypes(source)]);

function renamedOptions(source: ProjectSource): string[] {
  return Object.entries(OPTIONS).flatMap(([contract, renamed]) =>
    callsOf(source, new RegExp(`(?<![\\w$.])${contract}\\s*\\(`, 'g')).flatMap(({ at, written }) =>
      Object.entries(renamed)
        .filter(([former]) => keyOf(former).test(written))
        .map(([former, today]) => `${source.at(at)} (${former}, now ${today})`),
    ),
  );
}

function renamedTypes(source: ProjectSource): string[] {
  return [...source.code.matchAll(TYPE)].map(
    (match) => `${source.at(match.index)} (${match[0]}, now ${TYPES[match[0]] ?? ''})`,
  );
}

/** The name where an object writes a key: after a brace or a comma, before its colon, the parenthesis of a method or the end of a shorthand. */
function keyOf(name: string): RegExp {
  return new RegExp(`(?<=[{,]\\s*)${escapeRegExp(name)}(?=\\s*[:(,}])`);
}
