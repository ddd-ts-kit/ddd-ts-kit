import type { Source, SourceImport } from './source';
import type { SurveyFinding } from './survey-finding';

/** The packages of persistence and of the web: a model that names one changes when that tool does. */
const OUTER_PACKAGE =
  /^(?:typeorm|sequelize|sequelize-typescript|mongoose|knex|kysely|drizzle-orm|@prisma\/client|@mikro-orm\/[\w-]+|@typegoose\/typegoose|express|fastify|koa|hono|@nestjs\/[\w-]+|type-graphql)(?:\/|$)/;

const EXPORTED_CODE = /(?<![\w$.])export\s+(?:default\s+)?(?:async\s+)?(?:class|function|const|let|enum)(?![\w$])/;

/** The imports of a domain that lead outwards: the layers around it, an ORM, a web framework. */
export function domainOutwards(sources: readonly Source[]): SurveyFinding[] {
  const byFile = new Map(sources.map((source) => [source.file, source]));

  return sources
    .filter(({ role }) => role === 'domain')
    .flatMap(({ file, imports }) =>
      imports.flatMap((imported) => {
        const what = outer(imported, byFile);

        return what === undefined
          ? []
          : [
              {
                rule: 'layer/domain-purity' as const,
                file,
                line: imported.line,
                message: `the domain imports ${what}`,
              },
            ];
      }),
    );
}

function outer({ specifier, target }: SourceImport, byFile: ReadonlyMap<string, Source>): string | undefined {
  if (target === undefined) {
    return OUTER_PACKAGE.test(specifier) ? `the package ${specifier}` : undefined;
  }

  const there = byFile.get(target);

  return there !== undefined && isOutside(there) ? `the ${there.role}: ${target}` : undefined;
}

function isOutside(there: Source): boolean {
  return (
    there.role === 'application' ||
    there.role === 'presentation' ||
    // An interface kept beside its implementation is the port the domain is meant to see.
    (there.role === 'infrastructure' && EXPORTED_CODE.test(there.scan.code))
  );
}
