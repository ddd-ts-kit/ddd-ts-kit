import { IsArray, IsNotEmpty, IsString } from 'class-validator';
import { isRefusal } from '@ddd-ts-kit/kernel';
import type { Actor, BackgroundJob, BackgroundJobExecution, CommandBus } from '@ddd-ts-kit/kernel/application';
import { Background } from '@ddd-ts-kit/kernel/declarations';
import type { Infer } from '@ddd-ts-kit/validation';
import { classSchema } from '@ddd-ts-kit/validation/class-validator';
import { CancelAppointmentCommand } from '@/contexts/scheduling/calendars/application/commands/cancel-appointment/cancel-appointment.command';

/**
 * The appointments to cancel, named when the clearance was asked, and the reason their patients
 * read. A clearance enqueued before a deploy that changes these fields is read with the schema of
 * the new version: one it does not fit is dead with INVALID_JOB_PAYLOAD, never run. No field has an
 * initial value, which a field the stored payload lacks would take.
 */
class ClearCalendarPayloadFields {
  @IsString()
  @IsNotEmpty()
  declare calendarId: string;

  @IsArray()
  @IsString({ each: true })
  declare appointmentIds: string[];

  @IsString()
  declare reason: string;
}

const payloadSchema = classSchema(ClearCalendarPayloadFields);

export type ClearCalendarPayload = Infer<typeof payloadSchema>;

/** What an attempt left behind: the number of appointments of the payload already handled. */
interface ClearCalendarCheckpoint {
  readonly done: number;
}

/** A clearance of a few thousand appointments runs for minutes: each attempt has half an hour. */
const ATTEMPT_TIMEOUT = '30m';

/** The code of an appointment that is over: cancelled meanwhile, by its patient or by an attempt that died. */
const ENDED = 'APPOINTMENT_ENDED';

/**
 * Cancels the appointments of a clearance one by one, as the person who asked for it, and says
 * how far it went: each cancellation is its own command and its own unit of work, the checkpoint
 * after it lets the next attempt resume there, and the signal is read between two of them.
 */
@Background({ timeout: ATTEMPT_TIMEOUT, lease: '1m' })
export class ClearCalendarBackgroundJob implements BackgroundJob<ClearCalendarPayload> {
  static readonly jobName = 'scheduling.clear-calendar';

  /** Read by the worker before each run: a stored payload that does not fit it is dead, never run. */
  static readonly payload = payloadSchema;

  constructor(private readonly commands: CommandBus) {}

  async run(payload: ClearCalendarPayload, execution: BackgroundJobExecution): Promise<void> {
    const { appointmentIds } = payload;
    const total = appointmentIds.length;
    let done = doneBefore(execution.checkpoint);

    await execution.reportProgress({ done, total });

    for (const appointmentId of appointmentIds.slice(done)) {
      execution.signal.throwIfAborted();
      await this.cancel(appointmentId, payload.reason, execution.actor);
      done += 1;

      const checkpoint: ClearCalendarCheckpoint = { done };

      await execution.saveCheckpoint(checkpoint);
      await execution.reportProgress({ done, total });
    }
  }

  /** An appointment that is already over is what the clearance wants: the next one follows. */
  private async cancel(appointmentId: string, reason: string, actor: Actor): Promise<void> {
    try {
      await this.commands.execute(new CancelAppointmentCommand(actor, appointmentId, reason));
    } catch (error) {
      if (!isRefusal(error, ENDED)) {
        throw error;
      }
    }
  }
}

function doneBefore(checkpoint: unknown): number {
  return typeof checkpoint === 'object' &&
    checkpoint !== null &&
    'done' in checkpoint &&
    typeof checkpoint.done === 'number'
    ? checkpoint.done
    : 0;
}
