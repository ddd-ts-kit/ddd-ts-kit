import { stampOf, type ReadModelWrite } from '@ddd-ts-kit/kernel/application';
import { On, Projection } from '@ddd-ts-kit/kernel/declarations';
import { MoneyMoved } from '../../domain/events/money-moved.event';
import { Balances } from '../ports/balances.port';

@Projection('ledger.balances', { feed: 'event-store' }, [Balances])
export class BalancesProjection {
  constructor(private readonly balances: Balances) {}

  @On(MoneyMoved)
  async moved(event: MoneyMoved): Promise<ReadModelWrite> {
    return this.balances.upsertIfNewer(event.aggregateId, stampOf(event), (row) => ({
      accountId: event.aggregateId,
      cents: (row?.cents ?? 0) + event.cents,
    }));
  }
}
