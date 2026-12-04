import type { EventStamp } from '@ddd-ts-kit/kernel';
import { Criteria, scoped } from '@ddd-ts-kit/kernel/application';
import { TableReadModelStore } from '@ddd-ts-kit/kernel/read-model';
import { ContractSuite } from '../contract-suite';
import { criteriaContractDefinition } from '../criteria/criteria-contract-definition';
import type { CriteriaContractRow } from '../criteria/criteria-contract-row';
import { everything } from './everything';
import type { ReadModelTableUnderContract } from './read-model-table-under-contract';

type Row = CriteriaContractRow;

/** A suite about a `TableReadModelStore` over the table under contract. */
export abstract class ReadModelStoreSuite<
  Subject extends ReadModelTableUnderContract = ReadModelTableUnderContract,
> extends ContractSuite<Subject> {
  protected get store(): TableReadModelStore<Row> {
    return new TableReadModelStore(this.subject.table, criteriaContractDefinition);
  }

  protected put(written: Row, stamp: EventStamp): Promise<string> {
    return this.store.upsertIfNewer(written.id, stamp, () => written);
  }

  protected async ids(): Promise<string[]> {
    const page = await this.store.search(scoped(Criteria.of<Row>().orderBy('id'), everything));

    return page.items.map(({ id }) => id);
  }
}
