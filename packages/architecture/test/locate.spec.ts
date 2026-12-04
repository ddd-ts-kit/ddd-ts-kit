import { describe, expect, it } from 'vitest';
import { isTestFile, type Layer, type Location, locate, parseConfig } from '../src';

const DIVIDED = parseConfig({
  contexts: {
    scheduling: { classification: 'core', modules: { calendars: {}, waitlist: {} } },
    billing: { classification: 'supporting' },
  },
});

const billing = inContext('billing');
const scheduling = inContext('scheduling');

describe('locate, outside the contexts', () => {
  it.each<[string, Location['area']]>([
    ['src/main.ts', 'main'],
    ['src/other.ts', 'other'],
    ['src/shared-kernel/money.vo.ts', 'shared-kernel'],
    ['src/platform/database/database.ts', 'platform'],
    ['src/contexts', 'other'],
    ['src/contexts/billing', 'other'],
    ['app/contexts/billing/domain/x.ts', 'other'],
    ['test/e2e/issue-invoice.e2e.spec.ts', 'other'],
  ])('reads %s as %s', (file, area) => {
    expect(locate(DIVIDED, file)).toEqual({ area });
  });

  it('reads no context in a dot folder of the contexts directory: it is a tool', () => {
    expect(locate(DIVIDED, 'src/contexts/.claude/domain/a.ts')).toEqual({ area: 'other' });
    expect(locate(DIVIDED, 'src/contexts/.claude/.cc-writes/x.ts')).toEqual({ area: 'other' });
  });

  it('follows the directories of the config', () => {
    const config = parseConfig({
      sourceRoot: 'app',
      contextsDir: './modules/',
      sharedKernelDir: 'libs\\shared',
      platformDir: 'src/infra-platform',
    });

    expect(locate(config, 'app/main.ts')).toEqual({ area: 'main' });
    expect(locate(config, 'src/main.ts')).toEqual({ area: 'other' });
    expect(locate(config, 'modules/billing/domain/x.ts')).toEqual(billing('domain', 'x.ts'));
    expect(locate(config, 'libs/shared/money.ts')).toEqual({ area: 'shared-kernel' });
    expect(locate(config, 'src/infra-platform/config.ts')).toEqual({ area: 'platform' });
    expect(locate(config, 'app/contexts/billing/domain/x.ts')).toEqual({ area: 'other' });
  });
});

describe('locate, in a context', () => {
  const BILLING = 'src/contexts/billing';

  it.each<[string, Location]>([
    ['domain/aggregates/invoice.aggregate.ts', billing('domain', 'aggregates/invoice.aggregate.ts')],
    [
      'application/commands/issue-invoice/issue-invoice.handler.ts',
      billing('application', 'commands/issue-invoice/issue-invoice.handler.ts'),
    ],
    ['infrastructure/persistence/invoice.mapper.ts', billing('infrastructure', 'persistence/invoice.mapper.ts')],
    ['presentation/http/issue-invoice.route.ts', billing('presentation', 'http/issue-invoice.route.ts')],
    ['published-language/index.ts', billing('published-language', 'index.ts')],
    ['test/fakes/invoice.repository.fake.ts', billing('test', 'fakes/invoice.repository.fake.ts')],
    ['jobs/nightly.ts', billing('root', 'jobs/nightly.ts')],
  ])('reads the layer of %s and the path below it', (relative, location) => {
    expect(locate(DIVIDED, `${BILLING}/${relative}`)).toEqual(location);
  });

  it.each<[string, Location]>([
    ['billing.module.ts', billing('module', '')],
    ['other.module.ts', billing('root', '')],
    ['CONTEXT.md', billing('root', '')],
    // A directory import names the layer without a file.
    ['published-language', billing('published-language', '')],
    ['published-language.ts', billing('published-language', '')],
  ])('reads %s at the root of the context', (entry, location) => {
    expect(locate(DIVIDED, `${BILLING}/${entry}`)).toEqual(location);
  });

  it.each(['billing.codes.ts', 'billing.codes', 'billing.codes.js'])(
    'reads the code list %s at the root as it was in its role folder',
    (entry) => {
      const earlier = billing('domain', 'errors/codes.ts');

      expect(locate(DIVIDED, `${BILLING}/${entry}`)).toEqual(earlier);
      expect(locate(DIVIDED, `${BILLING}/domain/errors/codes.ts`)).toEqual(earlier);
    },
  );

  it('reads the permission set at the root as it was in its role folder, and no file named after another context', () => {
    const earlier = billing('application', 'authorization/billing.permissions.ts');

    expect(locate(DIVIDED, `${BILLING}/billing.permissions.ts`)).toEqual(earlier);
    expect(locate(DIVIDED, `${BILLING}/billing.permissions`)).toEqual(earlier);
    expect(locate(DIVIDED, `${BILLING}/shipping.codes.ts`)).toEqual(billing('root', ''));
  });
});

describe('locate, in a context divided into modules', () => {
  const SCHEDULING = 'src/contexts/scheduling';
  const calendars = { module: 'calendars' };
  const waitlist = { module: 'waitlist' };

  it.each<[string, Location]>([
    [
      'calendars/domain/aggregates/calendar.aggregate.ts',
      scheduling('domain', 'aggregates/calendar.aggregate.ts', calendars),
    ],
    [
      'waitlist/presentation/http/calendars/join-waitlist/join-waitlist.controller.ts',
      scheduling('presentation', 'http/calendars/join-waitlist/join-waitlist.controller.ts', waitlist),
    ],
    ['calendars/calendars.module.ts', scheduling('module', '', calendars)],
    ['calendars/test/builders/calendar.builder.ts', scheduling('test', 'builders/calendar.builder.ts', calendars)],
    [
      'test/unit/calendars/calendar.aggregate.spec.ts',
      scheduling('test', 'unit/calendar.aggregate.spec.ts', calendars),
    ],
    [
      'test/integration/waitlist/waitlist.repository.contract.spec.ts',
      scheduling('test', 'integration/waitlist.repository.contract.spec.ts', waitlist),
    ],
  ])('leaves the folder of the module out of %s', (relative, location) => {
    expect(locate(DIVIDED, `${SCHEDULING}/${relative}`)).toEqual(location);
  });

  it.each<[string, Location]>([
    ['test/fakes/calendar.repository.fake.ts', scheduling('test', 'fakes/calendar.repository.fake.ts')],
    ['presentation/http/calendars.routes.ts', scheduling('presentation', 'http/calendars.routes.ts')],
    [
      'application/waitlist/commands/join-waitlist/join-waitlist.handler.ts',
      scheduling('application', 'waitlist/commands/join-waitlist/join-waitlist.handler.ts'),
    ],
    // The module file of another module, and a folder the config does not declare: no module.
    ['calendars/waitlist.module.ts', scheduling('root', 'calendars/waitlist.module.ts')],
    ['orders/domain/order.aggregate.ts', scheduling('root', 'orders/domain/order.aggregate.ts')],
  ])('gives %s no module', (relative, location) => {
    expect(locate(DIVIDED, `${SCHEDULING}/${relative}`)).toEqual(location);
  });

  it.each<[string, Location]>([
    [
      'shared/infrastructure/persistence/scheduling.schema.ts',
      scheduling('infrastructure', 'persistence/scheduling.schema.ts', { shared: true }),
    ],
    [
      'shared/presentation/http/calendars.routes.ts',
      scheduling('presentation', 'http/calendars.routes.ts', { shared: true }),
    ],
    ['shared/test/worlds/scheduling.world.ts', scheduling('test', 'worlds/scheduling.world.ts', { shared: true })],
    // No domain and no application in shared/: a concept belongs to a module.
    ['shared/domain/services/pricing.service.ts', scheduling('root', 'shared/domain/services/pricing.service.ts')],
    ['shared/notes.ts', scheduling('root', 'shared/notes.ts')],
  ])('reads %s as what the modules share, or as a stray folder', (relative, location) => {
    expect(locate(DIVIDED, `${SCHEDULING}/${relative}`)).toEqual(location);
  });

  it('reads no shared folder in a context without modules', () => {
    expect(locate(DIVIDED, 'src/contexts/billing/shared/infrastructure/persistence/billing.schema.ts')).toEqual(
      billing('root', 'shared/infrastructure/persistence/billing.schema.ts'),
    );
  });

  it('reads no module in a context whose name an object answers by itself', () => {
    expect(locate(DIVIDED, 'src/contexts/constructor/calendars/domain/x.ts')).toEqual(
      inContext('constructor')('root', 'calendars/domain/x.ts'),
    );
  });
});

describe('isTestFile', () => {
  it.each([
    ['src/contexts/billing/application/commands/issue-invoice/issue-invoice.handler.spec.ts', true],
    ['src/contexts/billing/test/fakes/invoice.repository.fake.ts', true],
    ['src/contexts/scheduling/calendars/test/builders/calendar.builder.ts', true],
    ['src/contexts/scheduling/shared/test/worlds/scheduling.world.ts', true],
    ['test/e2e/issue-invoice.e2e.spec.ts', true],
    ['scripts/openapi.test.ts', true],
    ['src/contexts/billing/domain/aggregates/invoice.aggregate.ts', false],
    ['src/platform/database/database.ts', false],
    ['test/e2e/support/start-application.ts', false],
  ])('says of %s: %s', (file, expected) => {
    expect(isTestFile(file, locate(DIVIDED, file))).toBe(expected);
  });
});

type Placed = (layer: Layer, inside: string, where?: { module?: string; shared?: true }) => Location;

/** A place in a context, the path below its layer written as one text. */
function inContext(context: string): Placed {
  return (layer, inside, where = {}) => ({
    area: 'context',
    context,
    layer,
    inside: inside === '' ? [] : inside.split('/'),
    ...where,
  });
}
