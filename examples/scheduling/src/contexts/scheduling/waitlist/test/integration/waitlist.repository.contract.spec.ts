import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { executionContext, type Actor, type ExecutionContext } from '@ddd-ts-kit/kernel/application';
import { FixedClock, FixedExecutionScope } from '@ddd-ts-kit/kernel/testing';
import { repositoryContract, tenantIsolationContract } from '@ddd-ts-kit/testing/contracts';
import type { Waitlist } from '@/contexts/scheduling/waitlist/domain/aggregates/waitlist.aggregate';
import { Waiter } from '@/contexts/scheduling/waitlist/domain/value-objects/waiter.vo';
import { KnexWaitlistRepository } from '@/contexts/scheduling/waitlist/infrastructure/persistence/knex-waitlist.repository';
import { openTestDatabase, type TestDatabase } from '@/platform/database/open-test-database';
import { aWaitlist } from '@/contexts/scheduling/waitlist/test/builders/waitlist.builder';
import { FakeWaitlistRepository } from '@/contexts/scheduling/waitlist/test/fakes/waitlist.repository.fake';

const runner = { describe, it, expect, beforeEach, afterEach };

const expectations = {
  createAggregate: () => aWaitlist().joinedBy('patient-1').joinedBy('patient-2', 'surgery').build(),
  mutate: (changed: Waitlist) => {
    changed.join(
      Waiter.create({
        patientId: 'patient-9',
        appointmentTypeId: 'consultation',
        joinedAt: new Date('2026-01-02T00:00:00.000Z'),
      }),
      new Date('2026-01-02T00:00:00.000Z'),
    );
  },
  idOf: (subject: Waitlist) => subject.id,
  stateOf: (subject: Waitlist) => subject.toState(),
};

repositoryContract<Waitlist>(runner, {
  ...expectations,
  name: 'FakeWaitlistRepository',
  createRepository: () => new FakeWaitlistRepository(),
});

const clock = new FixedClock(new Date('2026-01-01T00:00:00.000Z'));
let database: TestDatabase;

beforeAll(async () => {
  database = await openTestDatabase();
});

afterAll(async () => {
  await database.close();
});

repositoryContract<Waitlist>(runner, {
  ...expectations,
  name: 'KnexWaitlistRepository',
  createRepository: async () => {
    await database.reset();

    return new KnexWaitlistRepository(database.persistence.database, new FixedExecutionScope(workOf('acme')), clock);
  },
});

/** No read and no write of one network reaches another, whatever the work in progress asks. */
tenantIsolationContract<Waitlist>(runner, {
  ...expectations,
  name: 'KnexWaitlistRepository',
  createRepository: async (scope) => {
    await database.reset();

    return new KnexWaitlistRepository(database.persistence.database, scope, clock);
  },
  elevatedReads: true,
});

function workOf(tenantId: string): ExecutionContext {
  const actor: Actor = { id: 'member-of-' + tenantId, type: 'user', tenantId, roles: [], attributes: {} };

  return executionContext({ correlationId: 'contract-spec', actor, origin: 'test' });
}
