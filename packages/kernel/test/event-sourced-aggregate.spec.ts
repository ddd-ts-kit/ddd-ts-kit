import { describe, expect, it } from 'vitest';
import type { DomainEvent } from '../src';
import { InMemoryEventStore } from '../src/event-sourcing';
import { appendChanges, takeRecordedEvents } from '../src/infrastructure';
import { AT, Account, AccountOpened, MoneyDeposited, Overdraft, type AccountEvent } from './support/bank/account';

describe('EventSourcedAggregate', () => {
  it('changes its state through the apply method of each event it records, and keeps the events for the save', () => {
    const account = Account.open('a1', 'Ada').deposit(500).withdraw(200);

    expect(account.toState()).toEqual({ holder: 'Ada', balance: 300, movements: 2 });
    expect(account.version).toBe(0);

    expect(takeRecordedEvents(account).map((event) => event.name)).toEqual([
      'bank.account.opened',
      'bank.account.deposited',
      'bank.account.withdrawn',
    ]);
  });

  it('decides on the state its events built: a refused command records nothing', () => {
    const account = Account.open('a1', 'Ada').deposit(100);

    takeRecordedEvents(account);

    expect(() => account.withdraw(500)).toThrow(Overdraft);
    expect(takeRecordedEvents(account)).toEqual([]);
  });

  it('is rebuilt by replaying its stream, at the version of the stream, recording nothing', () => {
    const account = Account.rehydrate('a1', {
      events: [new AccountOpened('a1', AT, 'Ada'), new MoneyDeposited('a1', AT, 500), new MoneyDeposited('a1', AT, 70)],
    });

    expect(account.toState()).toEqual({ holder: 'Ada', balance: 570, movements: 2 });
    expect(account.version).toBe(3);
    expect(takeRecordedEvents(account)).toEqual([]);
  });

  it('starts from a snapshot and replays only the events after it', () => {
    const account = Account.rehydrate('a1', {
      snapshot: { version: 10, state: { holder: 'Ada', balance: 1000, movements: 9 } },
      events: [new MoneyDeposited('a1', AT, 1)],
    });

    expect(account.toState()).toEqual({ holder: 'Ada', balance: 1001, movements: 10 });
    expect(account.version).toBe(11);
  });

  it('refuses a snapshot when nothing restores the state it kept', () => {
    const history = { snapshot: { version: 10, state: { holder: 'Ada', balance: 1000, movements: 9 } }, events: [] };

    expect(() => Account.rehydrateWithoutRestore('a1', history)).toThrow(
      'Account was given a snapshot and restores none: pass restore to replay',
    );
  });

  it('refuses a stream holding an event it has no apply method for, as one of a type it no longer knows', () => {
    const frozen: DomainEvent = { name: 'bank.account.frozen', aggregateId: 'a1', occurredAt: AT };

    expect(() => Account.rehydrate('a1', { events: [frozen as AccountEvent] })).toThrow(
      'Account has no apply method for "bank.account.frozen"',
    );
  });

  it('hands what it recorded since it was loaded to the append, then stands at the new version', async () => {
    const store = new InMemoryEventStore();
    const account = Account.open('a1', 'Ada').deposit(5);
    const appended: string[] = [];

    await appendChanges(account, async ({ expected, events }) => {
      appended.push(`${expected}: ${events.map((event) => event.name).join(', ')}`);
      await store.append('a1', expected, []);
    });

    await appendChanges(account, async ({ expected, events }) => {
      appended.push(`${expected}: ${events.length} event`);
    });

    expect(appended).toEqual(['0: bank.account.opened, bank.account.deposited', '2: 0 event']);
    expect(account.version).toBe(2);
  });

  it('keeps what it recorded when the append is refused, at the version it was loaded at', async () => {
    const account = Account.open('a1', 'Ada');

    await expect(appendChanges(account, () => Promise.reject(new Error('refused')))).rejects.toThrow('refused');

    await appendChanges(account, async ({ expected, events }) => {
      expect([expected, events.length]).toEqual([0, 1]);
    });
  });
});
