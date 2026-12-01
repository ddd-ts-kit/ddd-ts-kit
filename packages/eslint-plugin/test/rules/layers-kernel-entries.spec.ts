import { layerApplicationInward } from '../../src/rules/layer-application-inward';
import { layerDomainPurity } from '../../src/rules/layer-domain-purity';
import { at, BILLING, ruleTester, SAMPLE_CONFIG } from '../support/rule-tester';

const AGGREGATE = `${BILLING}/domain/aggregates/invoice.aggregate.ts`;
const HANDLER = `${BILLING}/application/commands/issue-invoice/issue-invoice.handler.ts`;
const ADAPTER = `${BILLING}/infrastructure/persistence/drizzle-invoice.repository.ts`;
const KERNEL = '@ddd-ts-kit/kernel';

/** The entries of the kernel for infrastructure and for tests: outer for both inner layers. */
const OUTER = ['infrastructure', 'event-sourcing', 'files', 'read-model', 'testing'];

const outerFrom = (file: string) =>
  OUTER.map((entry) => ({
    ...at(file, `import type { Outer } from '${KERNEL}/${entry}';`),
    errors: [{ messageId: 'entry' as const }],
  }));

ruleTester.run('layer-domain-purity, on the entries of the kernel', layerDomainPurity, {
  valid: [
    at(AGGREGATE, `import { AggregateRoot, type DomainEvent } from '${KERNEL}';`),
    at(AGGREGATE, `import type { Clock } from '${KERNEL}/application';`, {
      ...SAMPLE_CONFIG,
      domainAllowedPackages: [KERNEL, `${KERNEL}/application`],
    }),
    at(ADAPTER, `import { aggregateMapper } from '${KERNEL}/infrastructure';`),
    at(`${BILLING}/test/unit/invoice.aggregate.spec.ts`, `import { FixedClock } from '${KERNEL}/testing';`),
  ],
  invalid: [
    {
      ...at(AGGREGATE, `import type { Clock } from '${KERNEL}/application';`),
      errors: [
        {
          messageId: 'entry',
          data: {
            importer: 'The domain',
            specifier: `${KERNEL}/application`,
            what: 'the ports and the messages of the use cases',
            name: KERNEL,
          },
        },
      ],
    },
    ...outerFrom(AGGREGATE),
  ],
});

ruleTester.run('layer-application-inward, on the entries of the kernel', layerApplicationInward, {
  valid: [
    at(
      HANDLER,
      `import { NotFoundError } from '${KERNEL}';\nimport type { Clock } from '${KERNEL}/application';\nimport { CommandHandler } from '${KERNEL}/declarations';`,
    ),
    at(HANDLER, `import type { TableReadModelStore } from '${KERNEL}/read-model';`, {
      ...SAMPLE_CONFIG,
      applicationAllowedPackages: [KERNEL, `${KERNEL}/read-model`],
    }),
    at(ADAPTER, `import { InMemoryEventStore } from '${KERNEL}/event-sourcing';`),
  ],
  invalid: [
    {
      ...at(HANDLER, `import { InMemoryCache } from '${KERNEL}/infrastructure';`),
      errors: [
        {
          messageId: 'entry',
          data: {
            importer: 'The application layer',
            specifier: `${KERNEL}/infrastructure`,
            what: 'the single-process adapters and the persistence helpers',
            name: KERNEL,
            context: 'billing',
          },
        },
      ],
    },
    ...outerFrom(HANDLER),
  ],
});
