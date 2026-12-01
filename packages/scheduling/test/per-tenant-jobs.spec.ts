import { describe, expect, it } from 'vitest';
import { InvalidJobScheduleError, TenantDirectory, type JobExecution } from '@ddd-ts-kit/kernel/application';
import { InMemoryTenantDirectory } from '@ddd-ts-kit/kernel/infrastructure';
import { aBench } from './support/a-bench';
import { LedgerClosed } from './support/ledger-closed';
import { MINUTE } from './support/durations';
import { REMINDERS } from './support/job-names';
import { QUARTERLY } from './support/quarterly';
import { refuseUnhandledRejections } from './support/refuse-unhandled-rejections';

refuseUnhandledRejections();

describe('a job declared per tenant', () => {
  it('runs once per tenant of the directory, each run in that tenant', async () => {
    const { scheduler, scope } = aBench({ tenants: new InMemoryTenantDirectory(['acme', 'globex']) });
    const seen: { told: string | undefined; scoped: string | undefined; correlation: string }[] = [];

    scheduler.register({
      name: REMINDERS,
      schedule: QUARTERLY,
      tenancy: 'per-tenant',
      run: async (execution: JobExecution) => {
        const context = scope.require();

        seen.push({ told: execution.tenantId, scoped: context.tenantId, correlation: context.correlationId });
      },
    });

    await scheduler.runNow(REMINDERS);

    expect(seen).toEqual([
      { told: 'acme', scoped: 'acme', correlation: 'run-1' },
      { told: 'globex', scoped: 'globex', correlation: 'run-1' },
    ]);

    expect(scheduler.runs.map((run) => run.outcome)).toEqual(['succeeded']);
  });

  it('gives every tenant its run when one fails, then fails the occurrence with that error', async () => {
    const { scheduler } = aBench({ tenants: new InMemoryTenantDirectory(['acme', 'globex', 'initech']) });
    const ran: string[] = [];

    scheduler.register({
      name: REMINDERS,
      schedule: QUARTERLY,
      tenancy: 'per-tenant',
      run: async ({ tenantId = 'none' }) => {
        ran.push(tenantId);

        if (tenantId === 'globex') {
          throw new LedgerClosed('closed');
        }
      },
    });

    await scheduler.start();
    await scheduler.advance(2 * MINUTE);

    expect(ran).toEqual(['acme', 'globex', 'initech']);
    expect(scheduler.runs).toMatchObject([{ outcome: 'failed', errorCode: 'LEDGER_CLOSED' }]);
  });

  it('refuses a tenant id of the directory outside the grammar, and runs the others', async () => {
    const { scheduler } = aBench({ tenants: new ListedTenants(['acme', '*', 'globex']) });
    const ran: string[] = [];

    scheduler.register({
      name: REMINDERS,
      schedule: QUARTERLY,
      tenancy: 'per-tenant',
      run: async ({ tenantId = 'none' }) => {
        ran.push(tenantId);
      },
    });

    const run = await scheduler.runNow(REMINDERS);

    expect(ran).toEqual(['acme', 'globex']);
    expect(run).toMatchObject({ outcome: 'failed', errorCode: 'NOT_FOUND' });
  });

  it('stops before the next tenant once its run is aborted', async () => {
    const { scheduler } = aBench({ tenants: new InMemoryTenantDirectory(['acme', 'globex']) });
    const ran: string[] = [];
    let finished = (): void => undefined;

    const firstRun = new Promise<void>((resolve) => {
      finished = resolve;
    });

    scheduler.register({
      name: REMINDERS,
      schedule: QUARTERLY,
      tenancy: 'per-tenant',
      timeoutMs: 1_000,
      run: async ({ tenantId = 'none' }) => {
        ran.push(tenantId);
        await scheduler.advance(2_000);
        finished();
      },
    });

    await scheduler.runNow(REMINDERS);
    // `runNow` answers at the abort: the tenants go on, or stop, once the first run ended.
    await firstRun;
    await new Promise((resolve) => setImmediate(resolve));

    expect(ran).toEqual(['acme']);
    expect(scheduler.runs).toMatchObject([{ outcome: 'failed', errorCode: 'JOB_TIMEOUT' }]);
  });

  it('is refused by a scheduler that knows no tenants, while a global job runs in none', async () => {
    const { scheduler, scope } = aBench();
    let tenant: string | undefined = 'unset';

    expect(() =>
      scheduler.register({ name: REMINDERS, schedule: QUARTERLY, tenancy: 'per-tenant', run: async () => undefined }),
    ).toThrow(InvalidJobScheduleError);

    scheduler.register({
      name: REMINDERS,
      schedule: QUARTERLY,
      run: async () => {
        tenant = scope.require().tenantId;
      },
    });

    await scheduler.runNow(REMINDERS);

    expect(tenant).toBeUndefined();
  });
});

describe('the run of a job declared per tenant', () => {
  it('says how many tenants a per-tenant run reached, none included, and nothing for a global job', async () => {
    const { scheduler } = aBench({ tenants: new InMemoryTenantDirectory(['acme', 'globex']) });

    scheduler.register({ name: REMINDERS, schedule: QUARTERLY, tenancy: 'per-tenant', run: async () => undefined });

    expect(await scheduler.runNow(REMINDERS)).toMatchObject({ outcome: 'succeeded', tenants: 2 });

    const empty = aBench({ tenants: new InMemoryTenantDirectory([]) });
    let called = false;

    empty.scheduler.register({
      name: REMINDERS,
      schedule: QUARTERLY,
      tenancy: 'per-tenant',
      run: async () => {
        called = true;
      },
    });

    const reachedNobody = await empty.scheduler.runNow(REMINDERS);

    expect(called).toBe(false);
    expect(reachedNobody).toMatchObject({ outcome: 'succeeded', tenants: 0 });

    const global = aBench({ tenants: new InMemoryTenantDirectory(['acme']) });

    global.scheduler.register({ name: REMINDERS, schedule: QUARTERLY, run: async () => undefined });

    expect(await global.scheduler.runNow(REMINDERS)).not.toHaveProperty('tenants');
  });
});

/** A directory backed by storage, which the kit does not trust to hold only well-formed ids. */
class ListedTenants extends TenantDirectory {
  constructor(private readonly ids: readonly string[]) {
    super();
  }

  tenants(): Promise<readonly string[]> {
    return Promise.resolve(this.ids);
  }
}
