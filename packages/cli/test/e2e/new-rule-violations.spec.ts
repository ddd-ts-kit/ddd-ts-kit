import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { read } from '../helpers';
import { EditedProject } from './edited-project';
import { bin, runIn } from './run-in';
import { SLOW } from './stacks';

const BILLING = 'src/contexts/billing';
const PORT = `${BILLING}/application/ports/payment-gateway.port.ts`;
const ADAPTER = `${BILLING}/infrastructure/external/remote-payment-gateway.adapter.ts`;
const HANDLER = `${BILLING}/application/commands/issue-invoice/issue-invoice.handler.ts`;
const SERVICE = `${BILLING}/domain/services/pricing.service.ts`;
const VALUE_OBJECT = `${BILLING}/domain/value-objects/money.vo.ts`;
const JOB = `${BILLING}/application/scheduling/cancel-stale-invoices.job.ts`;
const EVENT_HANDLER = `${BILLING}/application/event-handlers/invoice-issued.event-handler.ts`;
const OTHER_JOB = `${BILLING}/application/scheduling/issue-invoices-monthly.job.ts`;
const ROLES = 'src/platform/auth/roles/roles.ts';
const READER = `${BILLING}/application/ports/search-invoices-reader.port.ts`;
const BARE = '@CommandHandler(IssueInvoiceCommand)';
/** The list a 0.1 project writes in the decorator: still read, and held to the same rules. */
const listing = (first: string): string => `@CommandHandler(IssueInvoiceCommand, [${first}, IdGenerator, Clock])`;
const SAVED = '    await this.invoiceRepository.save(invoice);\n';

/** The body of the generated handler. */
const ISSUED =
  '    const invoice = Invoice.create(this.ids.next(), this.clock.now());\n\n    await this.invoiceRepository.save(invoice);\n\n    return invoice.id;';

/** The same body as the templates wrote it until 0.17. */
const TARGETED = ISSUED.replaceAll('(invoice)', '(target)')
  .replace('const invoice', 'const target')
  .replace('invoice.id', 'target.id');

const SENT = "    await this.commands.execute(new CancelInvoiceCommand(systemActor('billing.cancel-stale-invoices')));";

const ADAPTER_IMPORT =
  "import { DrizzleInvoiceRepository } from '@/contexts/billing/infrastructure/persistence/drizzle-invoice.repository';\n";

const DECLARED =
  "import { DomainEventHandler } from '@ddd-ts-kit/kernel/declarations';\nimport { InvoiceIssued } from '@/contexts/billing/domain/events/invoice-issued.event';\n\n@DomainEventHandler(InvoiceIssued)";

const CACHING = `import { Cache } from '@ddd-ts-kit/kernel/application';\n${DECLARED.replace(/\)$/, ', [Cache])')}`;
const SPRAWL = `\nexport function sprawl(): number {\n  let total = 0;\n\n${'  total += 1;\n'.repeat(101)}\n  return total;\n}\n`;

interface Injection {
  /** The rule as the checker names it. */
  readonly rule: string;
  /** The rule as ESLint names it. */
  readonly eslint: string;
  readonly what: string;
  readonly file: string;
  /** What the generated file holds, and what the violation writes in its place; an empty `from` appends. */
  readonly from: string;
  readonly to: string;
}

const INJECTIONS: readonly Injection[] = [
  {
    rule: 'ports/abstract-class',
    eslint: 'ddd-ts-kit/ports-abstract-class',
    what: 'a port with a method body',
    file: PORT,
    from: 'export abstract class PaymentGateway {\n',
    to: 'export abstract class PaymentGateway {\n  charge(): void {}\n\n',
  },
  {
    rule: 'ports/implements-never-extends',
    eslint: 'ddd-ts-kit/ports-implements-never-extends',
    what: 'an adapter that extends its port',
    file: ADAPTER,
    from: 'implements PaymentGateway',
    to: 'extends PaymentGateway',
  },
  {
    rule: 'ports/no-token-constant',
    eslint: 'ddd-ts-kit/ports-no-token-constant',
    what: 'an upper-case constant in a dependency list',
    file: HANDLER,
    from: BARE,
    to: listing('INVOICE_REPOSITORY'),
  },
  {
    rule: 'ports/no-concrete-dependency',
    eslint: 'ddd-ts-kit/ports-no-concrete-dependency',
    what: 'a constructor parameter typed by the adapter instead of its port',
    file: HANDLER,
    from: `\n${BARE}\nexport class IssueInvoiceHandler implements CommandHandler<IssueInvoiceCommand> {\n  constructor(\n    private readonly invoiceRepository: InvoiceRepository,`,
    to: `${ADAPTER_IMPORT}\n${BARE}\nexport class IssueInvoiceHandler implements CommandHandler<IssueInvoiceCommand> {\n  constructor(\n    private readonly invoiceRepository: DrizzleInvoiceRepository,`,
  },
  {
    rule: 'ports/value-import',
    eslint: 'ddd-ts-kit/ports-value-import',
    what: 'a port of a dependency list imported as a type',
    file: HANDLER,
    from: BARE,
    to: listing('InvoiceRepository'),
  },
  {
    rule: 'declarations/constructor-injection',
    eslint: 'ddd-ts-kit/declarations-constructor-injection',
    what: 'a constructor parameter that names no single class',
    file: HANDLER,
    from: '    private readonly clock: Clock,\n',
    to: '    private readonly clock: Clock | undefined,\n',
  },
  {
    rule: 'declarations/constructor-injection',
    eslint: 'ddd-ts-kit/declarations-constructor-injection',
    what: 'a dependency list left in the decorator of a project that states them in constructors',
    file: HANDLER,
    from: BARE,
    to: '@CommandHandler(IssueInvoiceCommand, [InvoiceRepository, IdGenerator, Clock])',
  },
  {
    rule: 'clean/no-hash-private',
    eslint: 'ddd-ts-kit/clean-no-hash-private',
    what: 'a #private member',
    file: JOB,
    from: '  constructor(private readonly commands: CommandBus) {}',
    to: '  #runs = 0;\n\n  constructor(private readonly commands: CommandBus) {}',
  },
  {
    rule: 'clean/blank-lines',
    eslint: '@stylistic/padding-line-between-statements',
    what: 'a return glued to the statement above it',
    file: HANDLER,
    from: '\n\n    return invoice.id;',
    to: '\n    return invoice.id;',
  },
  {
    rule: 'clean/one-export-per-file',
    eslint: 'ddd-ts-kit/clean-one-export-per-file',
    what: 'a second exported class',
    file: SERVICE,
    from: '',
    to: '\nexport class RoundingService {}\n',
  },
  {
    rule: 'clean/file-size',
    eslint: 'ddd-ts-kit/clean-file-size',
    what: 'a file of more than 350 lines',
    file: SERVICE,
    from: '',
    to: 'void 0;\n'.repeat(350),
  },
  {
    rule: 'clean/function-size',
    eslint: 'ddd-ts-kit/clean-function-ceiling',
    what: 'a function of more than 100 lines',
    file: SERVICE,
    from: '',
    to: SPRAWL,
  },
  {
    rule: 'scheduling/job-triggers-use-case',
    eslint: 'ddd-ts-kit/scheduling-job-triggers-use-case',
    what: 'a job that sends no command',
    file: JOB,
    from: SENT,
    to: '    await Promise.resolve(execution);',
  },
  {
    rule: 'domain-events/dispatched-on-save',
    eslint: 'ddd-ts-kit/domain-events-dispatched-on-save',
    what: 'a handler that pulls the events of the aggregate it saved',
    file: HANDLER,
    from: SAVED,
    to: `${SAVED}    takeRecordedEvents(invoice);\n`,
  },
  {
    rule: 'domain-events/transactional-before-commit',
    eslint: 'ddd-ts-kit/domain-events-transactional-before-commit',
    what: 'a before-commit domain event handler given the cache',
    file: EVENT_HANDLER,
    from: DECLARED,
    to: CACHING,
  },
  {
    rule: 'tracing/platform-only',
    eslint: 'ddd-ts-kit/tracing-platform-only',
    what: 'a tracing import outside the platform',
    file: ADAPTER,
    from: '',
    to: "\nexport { withSpan } from '@ddd-ts-kit/tracing';\n",
  },
  {
    rule: 'imports/alias-only',
    eslint: 'ddd-ts-kit/imports-alias-only',
    what: 'a relative import of the same directory',
    file: HANDLER,
    from: "from '@/contexts/billing/application/commands/issue-invoice/issue-invoice.command';",
    to: "from './issue-invoice.command';",
  },
  {
    rule: 'imports/extension',
    eslint: 'ddd-ts-kit/imports-extension',
    what: 'an import that carries the extension the config does not write',
    file: HANDLER,
    from: "from '@/contexts/billing/application/commands/issue-invoice/issue-invoice.command';",
    to: "from '@/contexts/billing/application/commands/issue-invoice/issue-invoice.command.js';",
  },
  {
    rule: 'scheduling/job-name',
    eslint: 'ddd-ts-kit/scheduling-job-name',
    what: 'a job name that is not <context>.<job-name>',
    file: JOB,
    from: "@Scheduled('billing.cancel-stale-invoices'",
    to: "@Scheduled('CancelStale'",
  },
  {
    rule: 'domain/value-object-class',
    eslint: 'ddd-ts-kit/domain-value-object-class',
    what: 'a value object whose constructor is public',
    file: VALUE_OBJECT,
    from: '  private constructor(props: MoneyProps) {',
    to: '  constructor(props: MoneyProps) {',
  },
  {
    rule: 'domain/value-object-class',
    eslint: 'ddd-ts-kit/domain-value-object-class',
    what: 'a value of the model written as a function that builds a plain object',
    file: SERVICE,
    from: '',
    to: '\nexport const money = (amount: number, currency: string) => ({ amount, currency });\n',
  },
  {
    rule: 'naming/business-name',
    eslint: 'ddd-ts-kit/naming-business-name',
    what: 'a variable of a handler named with a generic word',
    file: HANDLER,
    from: '    return invoice.id;',
    to: '    const item = invoice;\n\n    return item.id;',
  },
  {
    rule: 'language/declared-vocabulary',
    eslint: 'ddd-ts-kit/language-declared-vocabulary',
    what: 'a role granted by its value in the platform, where the Role vocabulary of the platform declares it',
    file: ROLES,
    from: '[Role.Admin]: ',
    to: "'admin': ",
  },
];

/** Slow, opt-in (DDD_TS_KIT_E2E=1): one deliberate violation per rule of this wave, caught by the checker and by ESLint with the preset. */
describe.runIf(SLOW)('a violation of a rule of this wave, written into a generated project', () => {
  let project: EditedProject;

  beforeAll(() => {
    project = EditedProject.generate();
  }, 120_000);

  afterEach(() => {
    project.restore();
  });

  it('is absent from the files these tests edit, as generated', () => {
    expect(project.linted(PORT, ADAPTER, HANDLER, SERVICE, VALUE_OBJECT, JOB, OTHER_JOB, EVENT_HANDLER, ROLES)).toBe(
      '',
    );

    expect(project.checkedRules()).toEqual([]);
  }, 120_000);

  it.each(INJECTIONS)(
    'both analyzers catch $what ($rule)',
    ({ rule, eslint, file, from, to }) => {
      if (from === '') {
        project.append(file, to);
      } else {
        project.edit(file, from, to);
      }

      expect(project.checkedRules()).toContain(rule);
      expect(project.linted(file)).toContain(eslint);
    },
    120_000,
  );

  it('the ceiling of 100 lines is an error for the checker, whatever the severity of clean/function-size', () => {
    project.append(SERVICE, SPRAWL);

    expect(project.checked().filter((violation) => violation.ruleId === 'clean/function-size')).toEqual([
      expect.objectContaining({ severity: 'error', file: SERVICE }),
    ]);
  }, 120_000);

  it('ESLint catches a number without a name in the domain, a rule the checker leaves to it', () => {
    project.append(SERVICE, '\nexport function minutesIn(hours: number): number {\n  return hours * 60;\n}\n');

    expect(project.linted(SERVICE)).toContain('ddd-ts-kit/clean-no-magic-number');
  }, 120_000);

  it('the checker catches a padded block, the approximation of the layout the formatter holds', () => {
    project.edit(
      JOB,
      '  async run(execution: JobExecution): Promise<void> {\n',
      '  async run(execution: JobExecution): Promise<void> {\n\n',
    );

    expect(project.checkedRules()).toContain('clean/blank-lines');
    expect(project.unformatted(JOB)).toContain(JOB);
  }, 120_000);

  it('the checker catches a read port whose method is named list, a naming rule it holds alone', () => {
    project.edit(READER, '  abstract search(', '  abstract list(');

    expect(project.checked().filter((violation) => violation.ruleId === 'naming/search-not-list')).toEqual([
      expect.objectContaining({ severity: 'error', file: READER }),
    ]);
  }, 120_000);

  it('ESLint renames the aggregate a handler of 0.16 named target, with every use of it, and the checker is satisfied', () => {
    project.edit(HANDLER, ISSUED, TARGETED);

    expect(project.checkedRules()).toContain('naming/business-name');

    runIn(project.root, { command: bin('eslint'), args: ['--fix', HANDLER] });

    expect(read(project.root, HANDLER)).toContain(ISSUED);
    expect(project.checkedRules()).not.toContain('naming/business-name');
  }, 120_000);

  it('the checker catches two jobs under one name, project-wide', () => {
    project.edit(OTHER_JOB, 'billing.issue-invoices-monthly', 'billing.cancel-stale-invoices');

    expect(
      project
        .checked()
        .filter((violation) => violation.ruleId === 'scheduling/job-name')
        .map((violation) => violation.message)
        .join('\n'),
    ).toMatch(/billing\.cancel-stale-invoices[\s\S]*(?:unique|already|twice|two)/i);
  }, 120_000);
});
