import type { Message } from 'amqplib';
import { isTenantId } from '@ddd-ts-kit/kernel';
import { type IntegrationEvent } from '@ddd-ts-kit/kernel/application';

/** The envelope exactly as published, or `undefined` for a body that is not one (poison). */
export function decode(message: Message): IntegrationEvent | undefined {
  const body = parsed(message.content);

  if (!isEnvelope(body)) {
    return undefined;
  }

  return {
    id: body.id,
    type: body.type,
    version: body.version,
    occurredAt: body.occurredAt,
    payload: body.payload,
    ...(typeof body.traceparent === 'string' ? { traceparent: body.traceparent } : {}),
    ...(typeof body.correlationId === 'string' ? { correlationId: body.correlationId } : {}),
    ...(isTenantId(body.tenantId) ? { tenantId: body.tenantId } : {}),
  };
}

interface Envelope {
  readonly id: string;
  readonly type: string;
  readonly version: number;
  readonly occurredAt: string;
  readonly payload?: unknown;
  readonly traceparent?: unknown;
  readonly correlationId?: unknown;
  readonly tenantId?: unknown;
}

function parsed(content: Buffer): unknown {
  try {
    return JSON.parse(content.toString('utf8'));
  } catch {
    return undefined;
  }
}

function isEnvelope(body: unknown): body is Envelope {
  if (typeof body !== 'object' || body === null) {
    return false;
  }

  return (
    hasText(body, 'id') &&
    hasText(body, 'type') &&
    hasText(body, 'occurredAt') &&
    'version' in body &&
    typeof body.version === 'number' &&
    // A tenant outside the grammar could widen what the consumer reaches: the envelope is poison.
    (!('tenantId' in body) || body.tenantId === undefined || isTenantId(body.tenantId))
  );
}

function hasText(body: object, field: string): boolean {
  const value: unknown = Reflect.get(body, field);

  return typeof value === 'string' && value.length > 0;
}
