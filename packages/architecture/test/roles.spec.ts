import { describe, expect, it } from 'vitest';
import {
  BOUNDARY_NAMES,
  DECLARATION_DECORATORS,
  DECLARED_ROLES,
  DECORATOR_ENTRIES,
  declaredRoleAt,
  describeTarget,
  DISCOVERED_SUFFIXES,
  EDGE_SUFFIXES,
  isBackgroundJobFile,
  isJobFile,
  isModelFile,
  isOutsidePlace,
  isPastFact,
  isPastWord,
  isPortFile,
  isValueObjectFile,
  JAVASCRIPT_GLOBALS,
  locate,
  parseConfig,
  resolveImport,
  standardNamesIn,
} from '../src';

const CONFIG = parseConfig({ contexts: { scheduling: { classification: 'core', modules: { calendars: {} } } } });
const BILLING = 'src/contexts/billing';

describe('the role a file plays by its place', () => {
  it.each([
    [`${BILLING}/domain/repositories/invoice.repository.ts`, true],
    [`${BILLING}/application/ports/payment.port.ts`, true],
    ['src/contexts/scheduling/calendars/application/ports/clock.port.ts', true],
    [`${BILLING}/domain/repositories/invoice.repository.spec.ts`, false],
    [`${BILLING}/domain/repositories/invoice.ts`, false],
    [`${BILLING}/domain/services/pricing.port.ts`, false],
    [`${BILLING}/infrastructure/ports/payment.port.ts`, false],
    [`${BILLING}/test/ports/payment.port.ts`, false],
    ['src/platform/ports/payment.port.ts', false],
  ])('says whether %s is a port file: %s', (file, expected) => {
    expect(says(isPortFile, file)).toBe(expected);
  });

  it('reads a job in application/scheduling and a background job in application/background, specs aside', () => {
    expect(says(isJobFile, `${BILLING}/application/scheduling/send-reminders.job.ts`)).toBe(true);
    expect(says(isJobFile, `${BILLING}/application/scheduling/send-reminders.job.spec.ts`)).toBe(false);
    expect(says(isJobFile, `${BILLING}/application/background/send-receipt.background-job.ts`)).toBe(false);
    expect(says(isJobFile, `${BILLING}/infrastructure/scheduling/send-reminders.job.ts`)).toBe(false);
    expect(says(isJobFile, 'src/platform/scheduling/send-reminders.job.ts')).toBe(false);

    expect(says(isBackgroundJobFile, `${BILLING}/application/background/send-receipt.background-job.ts`)).toBe(true);

    expect(says(isBackgroundJobFile, `${BILLING}/application/background/send-receipt.background-job.spec.ts`)).toBe(
      false,
    );

    expect(says(isBackgroundJobFile, `${BILLING}/application/scheduling/send-reminders.job.ts`)).toBe(false);
    expect(says(isBackgroundJobFile, 'src/platform/background/send-receipt.background-job.ts')).toBe(false);
  });

  it('looks for a value of the model in the domain and in the shared kernel outside its presentation', () => {
    const model = (file: string): boolean => isModelFile(file, locate(CONFIG, file), CONFIG.sharedKernelDir);

    const valueObject = (file: string): boolean =>
      isValueObjectFile(file, locate(CONFIG, file), CONFIG.sharedKernelDir);

    expect(model(`${BILLING}/domain/services/pricing.service.ts`)).toBe(true);
    expect(model('src/shared-kernel/money.vo.ts')).toBe(true);
    expect(model('src/shared-kernel/presentation/money.schema.ts')).toBe(false);
    expect(model(`${BILLING}/domain/services/pricing.service.spec.ts`)).toBe(false);
    expect(model(`${BILLING}/application/commands/issue-invoice/issue-invoice.handler.ts`)).toBe(false);
    expect(model('src/platform/config.ts')).toBe(false);

    expect(valueObject(`${BILLING}/domain/value-objects/amount.vo.ts`)).toBe(true);
    expect(valueObject('src/shared-kernel/money.vo.ts')).toBe(true);
    expect(valueObject('src/shared-kernel/money.ts')).toBe(false);
    expect(valueObject('src/shared-kernel/presentation/money.vo.ts')).toBe(false);
    expect(valueObject(`${BILLING}/domain/value-objects/amount.vo.spec.ts`)).toBe(false);
    expect(valueObject(`${BILLING}/domain/aggregates/invoice.aggregate.ts`)).toBe(false);
  });

  it('reads the folders of infrastructure where a context meets a language that is not its own', () => {
    expect(isOutsidePlace(locate(CONFIG, `${BILLING}/infrastructure/anti-corruption/legacy-invoice.ts`))).toBe(true);
    expect(isOutsidePlace(locate(CONFIG, `${BILLING}/infrastructure/external/stripe.gateway.ts`))).toBe(true);
    expect(isOutsidePlace(locate(CONFIG, `${BILLING}/infrastructure/persistence/invoice.mapper.ts`))).toBe(false);
    expect(isOutsidePlace(locate(CONFIG, `${BILLING}/infrastructure`))).toBe(false);
    expect(isOutsidePlace(locate(CONFIG, 'src/platform/external/client.ts'))).toBe(false);
  });
});

describe('the role files of the declared style', () => {
  it.each([
    ['application/commands/issue-invoice/issue-invoice.handler.ts', 'CommandHandler'],
    ['application/queries/search-invoices/search-invoices.handler.ts', 'QueryHandler'],
    ['application/background/send-receipt.background-job.ts', 'Background'],
    ['application/scheduling/send-reminders.job.ts', 'Scheduled'],
    ['infrastructure/external/stripe-payment.gateway.ts', 'Gateway'],
    ['presentation/http/issue-invoice/issue-invoice.controller.ts', 'Controller'],
  ])('reads the role of %s: a class carrying @%s', (file, decorator) => {
    expect(declaredRoleAt(file)?.decorators).toContain(decorator);
  });

  it.each([
    'application/commands/issue-invoice/issue-invoice.handler.spec.ts',
    'application/commands/issue-invoice/issue-invoice.handler.d.ts',
    'application/commands/issue-invoice/issue-invoice.handler.js',
    'application/commands/issue-invoice/handler.ts',
    'domain/aggregates/invoice.aggregate.ts',
    'presentation/http/invoice.repository.ts',
  ])('reads no role in %s', (file) => {
    expect(declaredRoleAt(file)).toBeUndefined();
  });

  it('names every declaration decorator once, the ones of the edge with the entry they come from', () => {
    expect(new Set(DECLARATION_DECORATORS).size).toBe(DECLARATION_DECORATORS.length);
    expect(DECLARATION_DECORATORS).toEqual([...new Set(DECLARED_ROLES.flatMap((role) => role.decorators))]);

    expect(DECORATOR_ENTRIES).toEqual({
      Controller: '@ddd-ts-kit/http',
      Guard: '@ddd-ts-kit/http',
      RequestMapper: '@ddd-ts-kit/http',
      Serializer: '@ddd-ts-kit/http',
    });

    expect(EDGE_SUFFIXES).toEqual(['controller', 'guard', 'mapper', 'serializer']);
    expect(DISCOVERED_SUFFIXES).toContain('background-job');
    expect(DISCOVERED_SUFFIXES.filter((suffix) => EDGE_SUFFIXES.includes(suffix))).toEqual([]);
  });
});

describe('what a finding and a rule name', () => {
  it('describes what an import reaches', () => {
    const from = `${BILLING}/application/commands/issue-invoice/issue-invoice.handler.ts`;
    const described = (specifier: string): string => describeTarget(resolveImport(CONFIG, from, specifier));

    expect(described('zod')).toBe('"zod"');
    expect(described('node:fs')).toBe('"node:fs"');
    expect(described('@/contexts/catalog/domain/aggregates/product.aggregate.js')).toBe('catalog/domain');
    expect(described('@/contexts/catalog/catalog.module.js')).toBe('catalog/module file');
    expect(described('@/shared-kernel/money.vo.js')).toBe('shared-kernel');
    expect(described('@/platform/config.js')).toBe('platform');
    expect(described('@/main.js')).toBe('main');
    expect(described('$scripts/openapi.js')).toBe('scripts/openapi.ts');
  });

  it('reads the facts of an event as something that happened, never as a command', () => {
    expect(['issued', 'Taken', 'withdrawn', 'paid', 'held', 'set', 'sent', 'won'].every(isPastWord)).toBe(true);
    expect(['issue', 'cancel', 'book', 'show', 'pay'].some(isPastWord)).toBe(false);

    expect(isPastFact(['Issued'])).toBe(true);
    expect(isPastFact(['Price', 'Set'])).toBe(true);
    expect(isPastFact(['Set', 'Price'])).toBe(false);
    expect(isPastFact(['Issue'])).toBe(false);
    expect(isPastFact([])).toBe(false);
  });

  it('names the identifiers of a replacement text, and what the transport boundary declares itself', () => {
    expect(standardNamesIn('ExecutionContext or Actor')).toEqual(['ExecutionContext', 'Actor']);

    expect(standardNamesIn('AuditEntry of @ddd-ts-kit/audit (AuditStamp for audit columns)')).toEqual([
      'AuditEntry',
      'AuditStamp',
    ]);

    expect(standardNamesIn('nothing of the kernel')).toEqual([]);
    expect(BOUNDARY_NAMES).toEqual(['RequestContext']);
    expect(JAVASCRIPT_GLOBALS.has('Date')).toBe(true);
    expect(JAVASCRIPT_GLOBALS.has('Money')).toBe(false);
  });
});

/** Asks a predicate on the role of a file about a path, placed as `locate` places it. */
function says(role: (file: string, location: ReturnType<typeof locate>) => boolean, file: string): boolean {
  return role(file, locate(CONFIG, file));
}
