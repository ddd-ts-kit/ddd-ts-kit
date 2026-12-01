import type { Message, MessageType } from '@ddd-ts-kit/kernel/application';
import type { AuditProjection } from './audit-projection';
import type { AuditedMessage } from './audited-message';

/**
 * The same declaration for a message whose audited values are not its own fields: the
 * projector picks them, and names the ones to mask.
 * `auditedProjection(ExportCommand, (command) => ({ plain: { format: command.options.format } }))`.
 */
export function auditedProjection<M extends Message>(
  type: MessageType<M>,
  project: (message: M) => AuditProjection,
): AuditedMessage {
  return {
    type,
    masks: false,
    subjectless: [],
    project: (message) => (message instanceof type ? project(message) : {}),
  };
}
