import type { EventStamp } from '../../domain/event-stamp';
import type { StampedRow } from '../read-model/stamped-row';

/**
 * The three statements a store adapter gives for one table of stamped rows. The rule "apply
 * if newer" is written once above them, in `writeIfNewer`: an adapter only reads and writes.
 */
export abstract class ReadModelRows<Row> {
  /** The row of the key with its stamp, a deleted one included (without `row`). */
  abstract find(key: string): Promise<StampedRow<Row> | undefined>;

  /**
   * Inserts unless the key exists, and says whether it did. An entry without `row` is the trace
   * of a deletion delivered before the row it removes: the key, the stamp, and no data.
   */
  abstract insert(entry: StampedRow<Row>): Promise<boolean>;

  /**
   * Replaces the row of the key if it still holds the stamp `held`, and says whether it did. An
   * entry without `row` leaves the trace alone: nothing of the row that was deleted is kept.
   */
  abstract replace(entry: StampedRow<Row>, held: EventStamp): Promise<boolean>;
}
