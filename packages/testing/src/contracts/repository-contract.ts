import { isDeepStrictEqual } from 'node:util';
import { CONCURRENCY_CONFLICT, type Repository } from '@ddd-ts-kit/kernel';
import type { AggregateRoot } from '@ddd-ts-kit/kernel';
import type { Awaitable } from './awaitable';
import type { ContractRunner } from './contract-runner';
import { ContractSuite } from './contract-suite';
import { failureOf } from '../scenarios/failure-of';
import { codeOf } from '../scenarios/code-of';
import { conflictOf } from './conflict-of';
import { ReplaySuite } from './repository/replay-suite';
import type { RepositoryInUnitOfWork } from './repository/repository-in-unit-of-work';
import { STALE_WRITE } from './stale-write';

/** What a JSON column holds, as a row type states it: an object, a list, a string, a number or a boolean; SQL NULL is no value. */
export type JsonColumnValue = object | string | number | boolean;

export interface RepositoryContractOptions<A extends AggregateRoot<Id>, Id extends string | number> {
  readonly name: string;
  /** A fresh, empty repository; called before each test. */
  createRepository(): Awaitable<Repository<A, Id>>;
  /** A new valid aggregate with an id of its own at each call. */
  createAggregate(): A;
  /**
   * Any business operation that changes what `stateOf` returns, and records a change (an event, for an
   * event-sourced aggregate): a save of an aggregate with no pending change is a no-op for concurrency.
   * Optional: without it, the case of the stale save stays pending until the contract is given one.
   */
  mutate?(aggregate: A): void;
  /**
   * A new valid aggregate with an id of its own that takes a value `holder` holds where the storage keeps it
   * unique (an email, a number), for an adapter over a table with such a constraint. Optional: without it, the
   * case of the unique value is not run.
   */
  readonly createAggregateTaking?: (holder: A) => A;
  /**
   * The same new aggregate built once more: another instance under the id of `first`, with the value the
   * storage keeps unique, as a request delivered twice builds it. Optional: without it, the case of the
   * first saves made at once is not run.
   */
  readonly createAggregateAgain?: (first: A) => A;
  /**
   * A new valid aggregate with an id of its own that keeps `value` in a JSON column (`jsonb`). Optional: without
   * it, the case of the JSON column is not run. The contract hands it an object, a list and a string.
   */
  readonly createAggregateKeepingJson?: (value: JsonColumnValue) => A;
  /**
   * A repository bound to a unit of work, and the same storage as somebody else reaches it, on a connection of
   * their own; called before each test of the replay. Optional: without it, the cases of a stale write replayed
   * in its unit of work are not run. Give it where the storage serves several connections.
   */
  readonly createRepositoryInUnitOfWork?: () => Awaitable<RepositoryInUnitOfWork<A, Id>>;
  idOf(aggregate: A): Id;
  /** A plain-data view of the business state (not of `version`), compared with `toEqual`. */
  stateOf(aggregate: A): unknown;
}

/** Enough rounds for a storage that refuses one save in ten for its unique value to fail the case all but once in a hundred runs. */
const ROUNDS = 40;

/** The other instances of the aggregate of a round, saved with the first. */
const COPIES = [2, 3, 4, 5];

/** What the saves of one round are answered, in one order: one wrote the aggregate, the others lost the update. */
const ONE_SAVED = [CONCURRENCY_CONFLICT, CONCURRENCY_CONFLICT, CONCURRENCY_CONFLICT, CONCURRENCY_CONFLICT, 'saved'];

/** What every adapter of a `Repository` port, fake or real, guarantees to the application layer. */
export function repositoryContract<A extends AggregateRoot<Id>, Id extends string | number = string>(
  runner: ContractRunner,
  options: RepositoryContractOptions<A, Id>,
): void {
  new RepositorySuite(runner, options).describe(`${options.name} (repository contract)`);

  const { createRepositoryInUnitOfWork } = options;

  if (createRepositoryInUnitOfWork !== undefined) {
    new ReplaySuite(runner, { ...options, createRepositoryInUnitOfWork }).describe(
      `${options.name} (repository contract: a stale write replayed in its unit of work)`,
    );
  }
}

class RepositorySuite<A extends AggregateRoot<Id>, Id extends string | number> extends ContractSuite<
  Repository<A, Id>
> {
  constructor(
    runner: ContractRunner,
    private readonly options: RepositoryContractOptions<A, Id>,
  ) {
    super(runner, () => options.createRepository());
  }

  protected tests(): void {
    this.findsWhatWasSaved();
    this.keepsAggregatesApart();
    this.storesTheChangesOfLaterSaves();
    this.ignoresWhatWasNotSaved();
    this.refusesToOverwriteAnUnseenChange();
    this.refusesATakenUniqueValue();
    this.savesOnceAnAggregateSavedAtOnce();
    this.keepsAnyJsonValue();
  }

  private findsWhatWasSaved(): void {
    const { options } = this;

    this.it('finds a saved aggregate with the state it was saved in', async () => {
      const aggregate = options.createAggregate();

      await this.subject.save(aggregate);

      const found = await this.reload(aggregate);

      this.expect(options.idOf(found)).toBe(options.idOf(aggregate));
      this.expect(options.stateOf(found)).toEqual(options.stateOf(aggregate));
    });

    this.it('gives undefined for an id that was never saved', async () => {
      await this.subject.save(options.createAggregate());

      const unknownId = options.idOf(options.createAggregate());

      this.expect(await this.subject.findById(unknownId)).toBe(undefined);
    });
  }

  private keepsAggregatesApart(): void {
    const { options } = this;

    this.it('keeps aggregates apart', async () => {
      const first = options.createAggregate();
      const second = options.createAggregate();

      options.mutate?.(second);
      await this.subject.save(first);
      await this.subject.save(second);

      this.expect(options.stateOf(await this.reload(first))).toEqual(options.stateOf(first));
      this.expect(options.stateOf(await this.reload(second))).toEqual(options.stateOf(second));
    });
  }

  private storesTheChangesOfLaterSaves(): void {
    const { options } = this;

    this.it('stores the changes of a loaded aggregate that is saved again', async () => {
      const aggregate = options.createAggregate();

      await this.subject.save(aggregate);

      const loaded = await this.reload(aggregate);

      options.mutate?.(loaded);
      await this.subject.save(loaded);

      this.expect(options.stateOf(await this.reload(aggregate))).toEqual(options.stateOf(loaded));
    });

    this.it('accepts several saves of the same instance in a row', async () => {
      const aggregate = options.createAggregate();

      await this.subject.save(aggregate);
      options.mutate?.(aggregate);
      await this.subject.save(aggregate);

      this.expect(options.stateOf(await this.reload(aggregate))).toEqual(options.stateOf(aggregate));
    });
  }

  private ignoresWhatWasNotSaved(): void {
    const { options } = this;

    this.it('is not affected by a mutation that is not saved', async () => {
      const aggregate = options.createAggregate();
      // Copied: `stateOf` may hand out a live view of the aggregate about to be mutated.
      const saved = structuredClone(options.stateOf(aggregate));

      await this.subject.save(aggregate);

      options.mutate?.(aggregate);
      options.mutate?.(await this.reload(aggregate));

      this.expect(options.stateOf(await this.reload(aggregate))).toEqual(saved);
    });
  }

  private refusesToOverwriteAnUnseenChange(): void {
    const { options } = this;

    if (options.mutate === undefined) {
      this.todo(
        'refuses to overwrite a change it has not seen (give the contract a mutate that records a change of state)',
      );

      return;
    }

    this.it('refuses to overwrite a change it has not seen', async () => {
      const aggregate = options.createAggregate();

      await this.subject.save(aggregate);
      const mine = await this.reload(aggregate);
      const theirs = await this.reload(aggregate);

      // Copied: `stateOf` may hand out a live view of the aggregate about to be mutated.
      const before = structuredClone(options.stateOf(theirs));

      options.mutate?.(theirs);

      if (isDeepStrictEqual(before, options.stateOf(theirs))) {
        throw new Error('mutate changed nothing: give the contract a change of state');
      }

      await this.subject.save(theirs);
      // A save with no pending change refuses nothing, so the stale copy has a change of its own to save.
      options.mutate?.(mine);
      const failure = await failureOf(() => this.subject.save(mine));

      this.expect(conflictOf(failure)).toEqual(STALE_WRITE);
      this.expect(options.stateOf(await this.reload(aggregate))).toEqual(options.stateOf(theirs));
    });
  }

  private refusesATakenUniqueValue(): void {
    const { createAggregateTaking } = this.options;

    if (createAggregateTaking === undefined) {
      return;
    }

    this.it(
      'refuses a new aggregate that takes a unique value of another as a conflict, not a lost update',
      async () => {
        const holder = this.options.createAggregate();

        await this.subject.save(holder);

        const taker = createAggregateTaking(holder);
        const failure = await failureOf(() => this.subject.save(taker));

        this.expect(codeOf(failure)).toBe('CONFLICT');
        this.expect(await this.subject.findById(this.options.idOf(taker))).toBe(undefined);
        this.expect(this.options.stateOf(await this.reload(holder))).toEqual(this.options.stateOf(holder));
      },
    );
  }

  private savesOnceAnAggregateSavedAtOnce(): void {
    const { createAggregateAgain } = this.options;

    if (createAggregateAgain === undefined) {
      return;
    }

    this.it(
      'saves once a new aggregate saved several times at once, the others refused as a lost update, not for its unique value',
      async () => {
        const rounds: string[][] = [];

        for (let round = 0; round < ROUNDS; round += 1) {
          const first = this.options.createAggregate();
          const saved = [first, ...COPIES.map(() => createAggregateAgain(first))];

          rounds.push(await this.answersOf(saved));
        }

        this.expect(rounds).toEqual(new Array(ROUNDS).fill(ONE_SAVED));
      },
    );
  }

  /** What each save answered, in one order whichever came first: `saved`, or the code of its refusal. */
  private async answersOf(saved: readonly A[]): Promise<string[]> {
    const settled = await Promise.allSettled(saved.map((aggregate) => this.subject.save(aggregate)));

    return settled
      .map((save) => (save.status === 'fulfilled' ? 'saved' : String(codeOf(save.reason))))
      .sort((left, right) => left.localeCompare(right));
  }

  private keepsAnyJsonValue(): void {
    const { createAggregateKeepingJson } = this.options;

    if (createAggregateKeepingJson === undefined) {
      return;
    }

    this.it(
      'keeps an object, a list and a string in a JSON column, and reads each back as it was written',
      async () => {
        for (const value of [{ a: 1, b: [2, { c: 3 }] }, [1, { a: 2 }, 'x'], 'plain']) {
          const aggregate = createAggregateKeepingJson(value);

          await this.subject.save(aggregate);

          this.expect(this.options.stateOf(await this.reload(aggregate))).toEqual(this.options.stateOf(aggregate));
        }
      },
    );
  }

  private async reload(aggregate: A): Promise<A> {
    const found = await this.subject.findById(this.options.idOf(aggregate));

    if (found === undefined) {
      throw new Error('The saved aggregate was not found');
    }

    return found;
  }
}
