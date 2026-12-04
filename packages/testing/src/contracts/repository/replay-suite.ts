import { inspect, isDeepStrictEqual } from 'node:util';
import type { AggregateRoot, Repository } from '@ddd-ts-kit/kernel';
import { failureOf } from '../../scenarios/failure-of';
import type { Awaitable } from '../awaitable';
import { conflictOf } from '../conflict-of';
import type { ContractRunner } from '../contract-runner';
import { ContractSuite } from '../contract-suite';
import { gate } from '../gate';
import { STALE_WRITE } from '../stale-write';
import type { RepositoryContractOptions } from './repository-contract-options';
import type { RepositoryInUnitOfWork } from './repository-in-unit-of-work';

type ReplayOptions<A extends AggregateRoot<Id>, Id extends string | number> = Pick<
  RepositoryContractOptions<A, Id>,
  'createAggregate' | 'mutate' | 'idOf' | 'stateOf'
> & {
  createRepositoryInUnitOfWork(): Awaitable<RepositoryInUnitOfWork<A, Id>>;
};

/** A business operation that changes the state of an aggregate and records the change. */
type Mutate<A> = (aggregate: A) => void;

/** A unit of work still open, whose save of a stale copy was just answered. */
interface Refused<Id> {
  readonly id: Id;
  /** What the save of the stale copy was answered. */
  readonly refusal: unknown;
  /** Where the unit of work ran when it began. */
  readonly began: unknown;
}

/**
 * The promise of the reason `stale-write`: the unit of work whose save was refused is alive. The
 * work loads again, decides again and saves again inside the same `run`, and that run commits.
 */
export class ReplaySuite<A extends AggregateRoot<Id>, Id extends string | number> extends ContractSuite<
  RepositoryInUnitOfWork<A, Id>
> {
  constructor(
    runner: ContractRunner,
    private readonly options: ReplayOptions<A, Id>,
  ) {
    super(runner, () => options.createRepositoryInUnitOfWork());
  }

  protected tests(): void {
    const { mutate } = this.options;

    if (mutate === undefined) {
      this.todo(
        'replays a stale write in its unit of work (give the contract a mutate that records a change of state)',
      );

      return;
    }

    this.refusesTheStaleCopy(mutate);
    this.goesOnInTheSameRun(mutate);
  }

  private refusesTheStaleCopy(mutate: Mutate<A>): void {
    this.it(
      'refuses as a stale write, inside a unit of work, the save of a copy somebody else wrote since',
      async () => {
        const { answered } = await this.afterARefusal(mutate, async ({ refusal }) => refusal);

        this.expect(conflictOf(answered)).toEqual(STALE_WRITE);
      },
    );
  }

  private goesOnInTheSameRun(mutate: Mutate<A>): void {
    const { options } = this;

    this.it(
      'goes on in the same unit of work after a stale write: a fresh load sees the other write, its save is kept',
      async () => {
        const { answered, theirs } = await this.afterARefusal(mutate, async ({ id, began }) => {
          const fresh = await found(this.subject.repository, id);
          // Copied: `stateOf` may hand out a live view of the aggregate about to be mutated.
          const seen = structuredClone(options.stateOf(fresh));

          mutate(fresh);
          await this.subject.repository.save(fresh);

          return { id, seen, saved: options.stateOf(fresh), began, ended: await this.subject.whereItRuns?.() };
        });

        const { id, seen, saved, began, ended } = answered;

        this.expect(seen).toEqual(theirs);
        this.holds(!isDeepStrictEqual(saved, seen), 'mutate changed nothing: give the contract a change of state');
        this.expect(options.stateOf(await found(this.subject.elsewhere, id))).toEqual(saved);

        this.holds(
          isDeepStrictEqual(ended, began),
          `the save after the stale write did not run where the unit of work began: ${inspect(began)}, then ${inspect(ended)}`,
        );
      },
    );
  }

  /**
   * One unit of work that loads an aggregate, lets somebody else change it and commit, saves its
   * stale copy, then goes on as `goOn` says and ends. Somebody else writes from outside the run:
   * what `goOn` answered, and the state they left.
   */
  private async afterARefusal<T>(
    mutate: Mutate<A>,
    goOn: (refused: Refused<Id>) => Promise<T>,
  ): Promise<{ readonly answered: T; readonly theirs: unknown }> {
    const { options } = this;
    const { unitOfWork, repository, elsewhere } = this.subject;
    const aggregate = options.createAggregate();
    const id = options.idOf(aggregate);
    const loaded = gate();
    const written = gate();

    await elsewhere.save(aggregate);

    const inside = unitOfWork.run(async () => {
      const began = await this.subject.whereItRuns?.();
      const stale = await found(repository, id);

      loaded.open();
      await written.opened;
      // A save with no pending change refuses nothing, so the stale copy has a change of its own to save.
      mutate(stale);

      return goOn({ id, refusal: await failureOf(() => repository.save(stale)), began });
    });

    const outside = Promise.race([loaded.opened, inside])
      .then(() => this.changedElsewhere(id, mutate))
      .finally(() => written.open());

    const [answered, theirs] = await both(inside, outside);

    return { answered, theirs };
  }

  /** Somebody else loads the aggregate, changes it and saves it, committed: the state they left. */
  private async changedElsewhere(id: Id, mutate: Mutate<A>): Promise<unknown> {
    const { elsewhere } = this.subject;
    const theirs = await found(elsewhere, id);

    mutate(theirs);
    await elsewhere.save(theirs);

    return this.options.stateOf(theirs);
  }
}

async function found<A extends AggregateRoot<Id>, Id extends string | number>(
  repository: Repository<A, Id>,
  id: Id,
): Promise<A> {
  const aggregate = await repository.findById(id);

  if (aggregate === undefined) {
    throw new Error('The saved aggregate was not found');
  }

  return aggregate;
}

/** What both answered, once both have settled: no unit of work is left open behind a failure of the other. */
async function both<Left, Right>(left: Promise<Left>, right: Promise<Right>): Promise<[Left, Right]> {
  await Promise.allSettled([left, right]);

  return Promise.all([left, right]);
}
