import { describe, expect, it } from 'vitest';
import { leaksOf, modulesOf, NOTHING, projectOf } from './support/survey-fixtures';

const CLASS = 'export class Thing {}\n';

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

  it('follows the aliases of each tsconfig, comments and baseUrl included', () => {
    const root = projectOf({
      'tsconfig.json':
        '{\n  // the aliases\n  "compilerOptions": { "baseUrl": ".", "paths": { "@m/*": ["src/modules/*"], "users": ["src/modules/b/user.entity.ts"], "odd": 1 } },\n}',
      'apps/web/tsconfig.json': '{ "compilerOptions": { "paths": { "@m/*": ["./elsewhere/*"] } } }',
      'src/modules/a/a.ts':
        "import '@m/b/user.entity';\nimport 'users';\nimport 'src/modules/b/user.entity.js';\nimport 'zod';\n",
      'src/modules/b/user.entity.ts': CLASS,
      'src/modules/b/tsconfig.json': 'not json',
    });

    expect(leaksOf(root)).toEqual(
      [1, 2, 3].map((line) => `src/modules/a/a.ts:${line} context/published-language-only`),
    );
  });
});

describe('survey, between layers', () => {
  it('reports a domain that imports a layer around it or an outer package, in a project without modules', () => {
    const root = projectOf({
      'src/domain/order.ts': [
        "import '../useCases/pay';",
        "import '../infra/table';",
        "import './order.controller';",
        "import { Injectable } from '@nestjs/common';",
        "import 'date-fns';",
        "import './line';",
        '',
      ].join('\n'),
      'src/domain/line.ts': NOTHING,
      'src/domain/order.controller.ts': CLASS,
      'src/useCases/pay.ts': CLASS,
      'src/infra/table.ts': CLASS,
    });

    expect(leaksOf(root)).toEqual([1, 2, 3, 4].map((line) => `src/domain/order.ts:${line} layer/domain-purity`));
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

  it('judges a service outside any layer on the clock and the randomness, and no technical nor browser one', () => {
    const impure = 'export const all = () => [Date.now(), process.env.KEY, performance.now()];\n';

    const root = projectOf({
      'src/billing.service.ts': impure,
      'src/config.service.ts': impure,
      'src/web.service.ts': `import '@angular/core';\n${impure}`,
      'src/commands/run.ts': impure,
    });

    expect(leaksOf(root)).toEqual(['src/billing.service.ts:1 purity/no-system-clock']);
  });
});
