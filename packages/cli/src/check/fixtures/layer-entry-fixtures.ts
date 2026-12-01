import { CONFIG_FILE } from '../../config';
import { aggregate } from './aggregate';
import { config } from './config';
import type { Fixture } from './fixture';
import { handler } from './handler';
import { outsidePackageDeviation } from './outside-package-deviation';
import { PATHS } from './paths';
import { project } from './project';

const { AGGREGATE, HANDLER } = PATHS;

/** An allowed package of the kit does not allow its entries for an outer layer, adapters, wiring and test doubles. */
export const LAYER_ENTRY_FIXTURES: readonly Fixture[] = [
  {
    ruleId: 'layer/domain-purity',
    name: 'the test doubles of the kernel in the domain: the allow-list names the kernel, not its testing entry',
    expect: { file: AGGREGATE },
    files: project(
      aggregate(
        "import { FixedClock } from '@ddd-ts-kit/kernel/testing';\nexport class Invoice {}\nexport { FixedClock };\n",
      ),
    ),
  },
  {
    ruleId: 'layer/domain-purity',
    name: 'a port of the use cases in the domain: of the kernel the domain imports the root alone',
    expect: { file: AGGREGATE },
    files: project(
      aggregate(
        "import type { Clock } from '@ddd-ts-kit/kernel/application';\nexport class Invoice {}\nexport type At = Clock;\n",
      ),
    ),
  },
  {
    ruleId: 'layer/domain-purity',
    name: 'the root of the kernel in the domain',
    expect: 'pass',
    files: project(
      aggregate(
        "import { AggregateRoot, type DomainEvent } from '@ddd-ts-kit/kernel';\nexport class Invoice extends AggregateRoot<string> {}\nexport type Fact = DomainEvent;\n",
      ),
    ),
  },
  {
    ruleId: 'layer/domain-purity',
    name: 'the application entry of the kernel the allow-list of the domain names itself',
    expect: 'pass',
    files: project(
      aggregate(
        "import type { Clock } from '@ddd-ts-kit/kernel/application';\nexport class Invoice {}\nexport type At = Clock;\n",
      ),
      {
        [CONFIG_FILE]: config({
          domainAllowedPackages: ['@ddd-ts-kit/kernel', '@ddd-ts-kit/kernel/application'],
          deviations: [outsidePackageDeviation('domainAllowedPackages', '@ddd-ts-kit/kernel/application')],
        }),
      },
    ),
  },
  ...['infrastructure', 'event-sourcing', 'files', 'read-model', 'testing'].map(
    (entry): Fixture => ({
      ruleId: 'layer/application-inward',
      name: `the ${entry} entry of the kernel in a handler: a use case imports the root, the application entry and the declarations`,
      expect: { file: HANDLER },
      files: project(
        handler(
          `import type { Outer } from '@ddd-ts-kit/kernel/${entry}';\nexport class IssueInvoiceHandler {}\nexport type Used = Outer;\n`,
        ),
      ),
    }),
  ),
  {
    ruleId: 'layer/application-inward',
    name: 'the root, the application entry and the declarations of the kernel in a handler',
    expect: 'pass',
    files: project(
      handler(
        "import { NotFoundError } from '@ddd-ts-kit/kernel';\nimport type { Clock } from '@ddd-ts-kit/kernel/application';\nimport { CommandHandler } from '@ddd-ts-kit/kernel/declarations';\nexport class IssueInvoiceHandler {}\nexport type Used = [Clock, typeof NotFoundError, typeof CommandHandler];\n",
      ),
    ),
  },
  {
    ruleId: 'layer/application-inward',
    name: 'an authentication adapter of @ddd-ts-kit/auth in a handler: the allow-list names the package, not its adapters',
    expect: { file: HANDLER },
    files: project(
      handler(
        "import { passportAuthenticator } from '@ddd-ts-kit/auth/passport';\nexport class IssueInvoiceHandler {}\nexport { passportAuthenticator };\n",
      ),
    ),
  },
  {
    ruleId: 'layer/application-inward',
    name: 'an entry of @ddd-ts-kit/auth the allow-list names itself',
    expect: 'pass',
    files: project(
      handler(
        "import type { RelationTuple } from '@ddd-ts-kit/auth/rebac';\nexport class IssueInvoiceHandler {}\nexport type T = RelationTuple;\n",
      ),
      {
        [CONFIG_FILE]: config({
          applicationAllowedPackages: ['@ddd-ts-kit/kernel', '@ddd-ts-kit/auth', '@ddd-ts-kit/auth/rebac'],
          deviations: [outsidePackageDeviation('applicationAllowedPackages', '@ddd-ts-kit/auth/rebac')],
        }),
      },
    ),
  },
];
