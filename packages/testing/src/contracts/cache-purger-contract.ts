import { cacheTag, tenantCacheTags, type CachePurger } from '@ddd-ts-kit/kernel/application';
import type { Awaitable } from './awaitable';
import type { ContractRunner } from './contract-runner';
import { ContractSuite } from './contract-suite';

/** A shared cache with its purger: answers are filed under tags through the cache itself, then purged. */
export interface CachePurgerUnderContract {
  readonly purger: CachePurger;
  /** Has the cache keep an answer under `key`, filed under `tags`. */
  store(key: string, tags: readonly string[]): Awaitable<void>;
  /** Whether the cache still serves the answer under `key` without asking the application. */
  holds(key: string): Awaitable<boolean>;
}

export interface CachePurgerContractOptions {
  readonly name: string;
  /** A purger with its cache, holding nothing yet or nothing under the keys of the test; called before each test. */
  createPurger(): Awaitable<CachePurgerUnderContract>;
}

/** What every adapter of the kernel `CachePurger` port guarantees, the in-memory one included. */
export function cachePurgerContract(runner: ContractRunner, options: CachePurgerContractOptions): void {
  new CachePurgerSuite(runner, options).describe(`${options.name} (cache purger contract)`);
}

const MONDAY = cacheTag('calendar', 'c-1');
const TUESDAY = cacheTag('calendar', 'c-2');
const EVERY_CALENDAR = cacheTag('calendar');

class CachePurgerSuite extends ContractSuite<CachePurgerUnderContract> {
  constructor(runner: ContractRunner, options: CachePurgerContractOptions) {
    super(runner, () => options.createPurger());
  }

  protected tests(): void {
    this.purgesWhatATagNames();
    this.keepsWhatItDoesNotName();
    this.keepsTenantsApart();
    this.isIdempotent();
  }

  private purgesWhatATagNames(): void {
    this.it('purges the answers filed under a tag, and only those', async () => {
      await this.subject.store('/calendars/c-1', [MONDAY, EVERY_CALENDAR]);
      await this.subject.store('/calendars/c-2', [TUESDAY, EVERY_CALENDAR]);

      await this.subject.purger.purge([MONDAY]);

      this.holds(!(await this.subject.holds('/calendars/c-1')), 'the answer filed under the purged tag is still held');
      this.holds(await this.subject.holds('/calendars/c-2'), 'an answer filed under another tag was purged');
    });

    this.it('purges the answers filed under any of several tags, a kind reaching each of its elements', async () => {
      await this.subject.store('/calendars/c-1', [MONDAY, EVERY_CALENDAR]);
      await this.subject.store('/calendars/c-2', [TUESDAY, EVERY_CALENDAR]);
      await this.subject.store('/calendars', [EVERY_CALENDAR]);

      await this.subject.purger.purge([EVERY_CALENDAR]);

      for (const answer of ['/calendars/c-1', '/calendars/c-2', '/calendars']) {
        this.holds(
          !(await this.subject.holds(answer)),
          `the answer ${answer}, filed under the purged kind, is still held`,
        );
      }
    });
  }

  private keepsWhatItDoesNotName(): void {
    this.it('purges a tag written with the characters of a pattern, and nothing the pattern would match', async () => {
      const written = cacheTag('calendar', 'c.1(a)');

      await this.subject.store('/calendars/written', [written]);
      await this.subject.store('/calendars/matched', [cacheTag('calendar', 'cx1a')]);

      await this.subject.purger.purge([written]);

      this.holds(
        !(await this.subject.holds('/calendars/written')),
        'the answer filed under a tag written with the characters of a pattern is still held',
      );

      this.holds(
        await this.subject.holds('/calendars/matched'),
        'an answer was purged because the purged tag, read as a pattern, matches its tag',
      );
    });
  }

  private keepsTenantsApart(): void {
    this.it('keeps the answers of another tenant', async () => {
      const [ofAcme = MONDAY, ofGlobex = MONDAY] = [
        ...tenantCacheTags([MONDAY], 'acme'),
        ...tenantCacheTags([MONDAY], 'globex'),
      ];

      await this.subject.store('/acme/calendars/c-1', [ofAcme]);
      await this.subject.store('/globex/calendars/c-1', [ofGlobex]);

      await this.subject.purger.purge([ofAcme]);

      this.holds(
        !(await this.subject.holds('/acme/calendars/c-1')),
        'the answer of the tenant whose tag was purged is still held',
      );

      this.holds(
        await this.subject.holds('/globex/calendars/c-1'),
        'the answer of another tenant was purged by the same tag',
      );
    });
  }

  private isIdempotent(): void {
    this.it('purges nothing for a tag nothing is filed under, an empty list, or a second time', async () => {
      await this.subject.store('/calendars/c-2', [TUESDAY]);

      await this.subject.purger.purge([cacheTag('calendar', 'unknown')]);
      await this.subject.purger.purge([]);
      await this.subject.purger.purge([MONDAY]);
      await this.subject.purger.purge([MONDAY]);

      this.holds(
        await this.subject.holds('/calendars/c-2'),
        'an answer was purged by a tag it is not filed under, by an empty list or by a second purge',
      );
    });
  }
}
