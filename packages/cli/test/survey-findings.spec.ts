import { describe, expect, it } from 'vitest';
import { cli } from './helpers';
import { CLASS, leaksOf, modulesOf, NOTHING, projectOf } from './support/survey-fixtures';

describe('survey, the modules it recognises', () => {
  it('takes the folders of modules/, without the shared ones nor what is inside a module', () => {
    const root = projectOf({
      'src/modules/billing/a.ts': NOTHING,
      'src/modules/billing/features/x/b.ts': NOTHING,
      'src/modules/ordering/c.ts': NOTHING,
      'src/modules/shared/d.ts': NOTHING,
      'src/modules/index.ts': NOTHING,
    });

    expect(modulesOf(root)).toEqual([
      { directory: 'src/modules/billing', files: 2 },
      { directory: 'src/modules/ordering', files: 1 },
    ]);
  });

  it('takes, without such a folder, the directories named after their Nest module', () => {
    const root = projectOf({
      'src/app.module.ts': NOTHING,
      'src/user/user.module.ts': NOTHING,
      'src/article/article.module.ts': NOTHING,
      'src/config/other.module.ts': NOTHING,
    });

    expect(modulesOf(root)).toEqual([
      { directory: 'src/article', files: 1 },
      { directory: 'src/user', files: 1 },
    ]);
  });

  it('takes the Nest modules of an application beside the features of another, and no layer for a module', () => {
    const root = projectOf({
      'apps/web/src/features/x/a.ts': NOTHING,
      'apps/web/src/features/y/b.ts': NOTHING,
      'apps/web/src/audit/audit.module.ts': NOTHING,
      'apps/api/src/user/user.module.ts': NOTHING,
      'apps/api/src/article/article.module.ts': NOTHING,
      'apps/api/src/domain/domain.module.ts': NOTHING,
      'apps/api/src/infrastructure/mail/mail.module.ts': NOTHING,
      'apps/api/src/database/database.module.ts': NOTHING,
    });

    expect(modulesOf(root)).toEqual(
      ['apps/api/src/article', 'apps/api/src/user', 'apps/web/src/features/x', 'apps/web/src/features/y'].map(
        (directory) => ({ directory, files: 1 }),
      ),
    );
  });

  it('draws no boundary around a single module, and takes the folder it is given', () => {
    const root = projectOf({
      'src/modules/billing/a.ts': NOTHING,
      'src/areas/x/a.ts': NOTHING,
      'src/areas/y/b.ts': NOTHING,
    });

    expect(modulesOf(root)).toEqual([]);

    expect(modulesOf(root, '--modules', 'src/areas/')).toEqual([
      { directory: 'src/areas/x', files: 1 },
      { directory: 'src/areas/y', files: 1 },
    ]);
  });
});

describe('survey, between modules', () => {
  it('reports two modules that need each other once, where the thin side starts', () => {
    const root = projectOf({
      'src/modules/a/one.ts': "import '../b/two';\nimport '../b/three';\n",
      'src/modules/b/two.ts': NOTHING,
      'src/modules/b/three.ts': "\nimport '../a/one';\n",
      'src/modules/c/four.ts': "import '../d/five';\n",
      'src/modules/d/five.ts': "import '../c/four';\n",
    });

    expect(leaksOf(root)).toEqual([
      'src/modules/b/three.ts:2 context/no-cycle',
      'src/modules/c/four.ts:1 context/no-cycle',
    ]);
  });

  it('reports the model and the storage of another module, not its events nor what its entry composes', () => {
    const root = projectOf({
      'src/modules/a/a.module.ts': "import '../b/user.entity';\n",
      'src/modules/a/a.ts': [
        "import '../b/user.entity';",
        "import '../b/infra/table';",
        "import '../b/domain/events/paid.event';",
        "import '../b/b.service';",
        "import '../b';",
        '',
      ].join('\n'),
      'src/modules/b/user.entity.ts': CLASS,
      'src/modules/b/infra/table.ts': CLASS,
      'src/modules/b/domain/events/paid.event.ts': CLASS,
      'src/modules/b/b.service.ts': CLASS,
      'src/modules/b/index.ts': NOTHING,
    });

    expect(leaksOf(root)).toEqual([
      'src/modules/a/a.ts:1 context/published-language-only',
      'src/modules/a/a.ts:2 context/published-language-only',
    ]);
  });

  it('reports an entity kept under events/, and an application of that name hides nothing', () => {
    const root = projectOf({
      'apps/events/src/modules/a/a.ts': "import '../b/events/paid.entity';\nimport '../b/domain/b';\n",
      'apps/events/src/modules/b/events/paid.entity.ts': CLASS,
      'apps/events/src/modules/b/domain/b.ts': CLASS,
    });

    expect(leaksOf(root)).toEqual(
      [1, 2].map((line) => `apps/events/src/modules/a/a.ts:${line} context/published-language-only`),
    );
  });

  it('reports Nest module files that import each other, and a longer cycle once', () => {
    const root = projectOf({
      'src/modules/a/a.module.ts': "import '../b/b.module';\n",
      'src/modules/b/b.module.ts': "import '../a/a.module';\n",
      'src/modules/c/c.ts': "import '../d/d';\n",
      'src/modules/d/d.ts': "import '../e/e';\n",
      'src/modules/e/e.ts': "import '../c/c';\nimport '../f/f';\n",
      'src/modules/f/f.ts': "import '../g/g';\n",
      'src/modules/g/g.ts': "import '../e/e';\n",
    });

    expect(leaksOf(root)).toEqual([
      'src/modules/a/a.module.ts:1 context/no-cycle',
      'src/modules/c/c.ts:1 context/no-cycle',
    ]);

    expect(cli(root, 'survey').stdout).toContain('modules need each other in a cycle: c -> d -> e -> c');
  });

  it('names two modules of one name by their path', () => {
    const root = projectOf({
      'apps/a/modules/user/user.ts': "import '../../../b/modules/user/user.entity';\n",
      'apps/a/modules/other/a.ts': NOTHING,
      'apps/b/modules/user/user.entity.ts': CLASS,
      'apps/b/modules/other/b.ts': NOTHING,
    });

    expect(cli(root, 'survey').stdout).toContain('apps/a/modules/user imports the inside of apps/b/modules/user: ');
  });
});

describe('survey, between layers', () => {
  it('reports a domain that imports a layer around it or an outer package, in a project without modules', () => {
    const root = projectOf({
      'src/domain/order.ts': [
        "import '../useCases/pay';",
        "import '../infra/table';",
        "import './price.resolver';",
        "import { Injectable } from '@nestjs/common';",
        "import 'date-fns';",
        "import './line';",
        '',
      ].join('\n'),
      'src/domain/line.ts': NOTHING,
      'src/domain/price.resolver.ts': CLASS,
      'src/useCases/pay.ts': CLASS,
      'src/infra/table.ts': CLASS,
    });

    expect(leaksOf(root)).toEqual([1, 2, 4].map((line) => `src/domain/order.ts:${line} layer/domain-purity`));
  });

  it('reads each application of a repository cut in layers from its own folder', () => {
    const root = projectOf({
      'apps/a/src/domain/order.ts': "import '../infra/table';\n",
      'apps/a/src/infra/table.ts': CLASS,
      'apps/long-name/src/domain/user.ts': "import '../application/join';\n",
      'apps/long-name/src/application/join.ts': CLASS,
    });

    expect(leaksOf(root)).toEqual([
      'apps/a/src/domain/order.ts:1 layer/domain-purity',
      'apps/long-name/src/domain/user.ts:1 layer/domain-purity',
    ]);
  });

  it('sees an outer layer shared around the modules, or beside the folder of the inner ones', () => {
    const root = projectOf({
      'src/modules/a/domain/order.ts': "import '../../../shared/infrastructure/db';\n",
      'src/modules/b/domain/user.ts': NOTHING,
      'src/shared/infrastructure/db.ts': CLASS,
      'lib/core/domain/line.ts': "import '../../adapters/db';\n",
      'lib/core/application/pay.ts': NOTHING,
      'lib/adapters/db.ts': CLASS,
    });

    expect(leaksOf(root)).toEqual([
      'lib/core/domain/line.ts:1 layer/domain-purity',
      'src/modules/a/domain/order.ts:1 layer/domain-purity',
    ]);
  });

  it('takes an interface kept beside its implementation for the port it is', () => {
    const root = projectOf({
      'src/domain/order.ts': "import '../database/order.repository.port';\nimport '../repos/orders';\n",
      'src/application/pay.ts': NOTHING,
      'src/database/order.repository.port.ts': CLASS,
      'src/repos/orders.ts': 'export interface Orders {}\nexport abstract class Lines {}\n',
    });

    expect(leaksOf(root)).toEqual([]);
  });
});

describe('survey, the purity of the business code', () => {
  it('reports the clock, the randomness and the environment of the domain and of the use cases', () => {
    const root = projectOf({
      'src/modules/a/commands/pay.ts':
        "import { v4 } from 'uuid';\nexport const at = Date.now();\nexport const key = process.env.KEY;\n",
      'src/modules/a/commands/pay.controller.ts': 'export const at = Date.now();\n',
      'src/modules/b/domain/order.ts':
        "import { randomUUID } from 'node:crypto';\nimport { randomBytes } from 'crypto';\nexport const id = () => randomUUID();\nexport const took = performance.now();\n",
    });

    expect(leaksOf(root)).toEqual([
      'src/modules/a/commands/pay.ts:2 purity/no-system-clock',
      'src/modules/b/domain/order.ts:4 purity/no-system-clock',
      'src/modules/a/commands/pay.ts:1 purity/no-ambient-randomness',
      'src/modules/b/domain/order.ts:2 purity/no-ambient-randomness',
      'src/modules/b/domain/order.ts:3 purity/no-ambient-randomness',
      'src/modules/a/commands/pay.ts:3 purity/no-environment',
    ]);
  });

  it('says nothing of the types of a package, nor of what checks an id', () => {
    const root = projectOf({
      'src/a.use-case.ts':
        "import type { V4Options } from 'uuid';\nimport { validate } from 'uuid';\nimport type { Stats } from 'node:fs';\n",
      'src/b.use-case.ts': "import { validate, v4 } from 'uuid';\nimport { readFile } from 'node:fs/promises';\n",
    });

    expect(leaksOf(root)).toEqual([
      'src/b.use-case.ts:1 purity/no-ambient-randomness',
      'src/b.use-case.ts:2 purity/no-environment',
    ]);
  });

  it('judges a service outside any layer on the clock and the randomness, and no technical nor browser one', () => {
    const impure = 'export const all = () => [Date.now(), process.env.KEY, performance.now()];\n';

    const root = projectOf({
      'src/billing.service.ts': impure,
      'src/config.service.ts': impure,
      'src/overtime.service.ts': impure,
      'ui/package.json': '{ "dependencies": { "react": "19" } }',
      'ui/orders.service.ts': impure,
      'src/web.service.ts': `import '@angular/core';\n${impure}`,
      'src/commands/run.ts': impure,
    });

    expect(leaksOf(root)).toEqual([
      'src/billing.service.ts:1 purity/no-system-clock',
      'src/overtime.service.ts:1 purity/no-system-clock',
    ]);
  });
});
