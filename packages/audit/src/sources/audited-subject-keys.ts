import type {
  AuditRecord,
  AuditTrail,
  ExecutionContext,
  SubjectKey,
  SubjectKeyStore,
} from '@ddd-ts-kit/kernel/application';
import type { AuditSource } from './audit-source';
import { failureReason } from './failure-reason';
import { recordIn } from './record-in';

/** The action of the entry an erasure writes. */
export const SUBJECT_ERASURE_ACTION = 'personal-data:erase';

export interface AuditedSubjectKeysOptions extends AuditSource {
  /**
   * Told when the entry of a failed erasure could not be written: the caller receives the
   * failure of the erasure, not the one of its audit. The entry of an erasure that succeeded is
   * not optional: when it cannot be written, `erase` rejects with that error.
   */
  readonly onLostRecord?: (error: unknown, record: AuditRecord | undefined) => void;
}

/**
 * The keys of the data subjects, with every erasure written to the trail, whatever asked for it:
 * a script, a command, a job. The entry has category `data-access`, action
 * `personal-data:erase`, the subject as resource of type `data-subject`, and says in `changes`
 * whether a key was destroyed (`keyDestroyed`). `keyFor` and `find` pass through.
 *
 * The keys and the trail may share no transaction (two databases, or a script that opens none),
 * so the order is chosen: the actor is read first, and an erasure outside an execution context
 * is refused before any key is touched; then the key is destroyed, then the entry is written,
 * dated once the store has answered. An entry never states an erasure that did not happen. When
 * the entry cannot be written, the erasure fails with that error: run it again, it finds no key
 * left and records that, at a later date, which only delays the instant the erasure is said to
 * be complete. Inside a unit of work over one database, the destruction and the entry commit
 * together or not at all, and a failure is the one of the work around them.
 */
export function auditedSubjectKeys(
  keys: SubjectKeyStore,
  trail: AuditTrail,
  options: AuditedSubjectKeysOptions,
): SubjectKeyStore {
  return new AuditedSubjectKeyStore(keys, trail, options);
}

class AuditedSubjectKeyStore implements SubjectKeyStore {
  constructor(
    private readonly keys: SubjectKeyStore,
    private readonly trail: AuditTrail,
    private readonly options: AuditedSubjectKeysOptions,
  ) {}

  keyFor(subject: string): Promise<SubjectKey> {
    return this.keys.keyFor(subject);
  }

  find(keyId: string): Promise<SubjectKey | undefined> {
    return this.keys.find(keyId);
  }

  async erase(subject: string): Promise<boolean> {
    const context = this.options.scope.require();
    const erased = await this.orRecordFailure(context, subject);

    await this.trail.record(
      this.recordOf(context, subject, { outcome: 'succeeded', changes: { keyDestroyed: erased } }),
    );

    return erased;
  }

  private async orRecordFailure(context: ExecutionContext, subject: string): Promise<boolean> {
    try {
      return await this.keys.erase(subject);
    } catch (error) {
      await this.recordFailure(context, subject, error);

      throw error;
    }
  }

  private async recordFailure(context: ExecutionContext, subject: string, failure: unknown): Promise<void> {
    let record: AuditRecord | undefined;

    try {
      record = this.recordOf(context, subject, { outcome: 'failed', reason: failureReason(failure) });
      await this.trail.record(record);
    } catch (error) {
      this.options.onLostRecord?.(error, record);
    }
  }

  private recordOf(
    context: ExecutionContext,
    subject: string,
    result: Pick<AuditRecord, 'outcome' | 'reason' | 'changes'>,
  ): AuditRecord {
    return recordIn(context, this.options, {
      category: 'data-access',
      action: SUBJECT_ERASURE_ACTION,
      resource: { type: 'data-subject', id: subject },
      ...result,
    });
  }
}
