import {
  executionContext,
  type Actor,
  type ExecutionContext,
  type ExecutionContextExtensionValues,
  type ExecutionOrigin,
  type Session,
  type TenantElevation,
} from '@ddd-ts-kit/kernel/application';
import type { Buildable } from '../builders/buildable';
import { Builder } from '../builders/builder';
import type { Defaults } from '../builders/defaults';
import { resolve } from '../builders/resolve';
import { sequence } from '../builders/sequence';
import { aTestUser } from './a-test-user';

interface ExecutionContextProps {
  correlationId: string;
  causationId: string | undefined;
  actor: Actor | undefined;
  session: Session | undefined;
  tenantId: string | undefined;
  elevation: TenantElevation | undefined;
  locale: string | undefined;
  deadline: Date | undefined;
  origin: ExecutionOrigin;
  extensions: ExecutionContextExtensionValues;
}

/**
 * By default the work of a user of its own, of origin `test`, with a correlation id of its
 * own: `correlation-1`, `correlation-2`... Built with `executionContext`, so the tenant is
 * that of the actor unless said otherwise.
 */
export class ExecutionContextBuilder extends Builder<ExecutionContextProps, ExecutionContext> {
  correlatedBy(correlationId: string): this {
    return this.with('correlationId', correlationId);
  }

  causedBy(causationId: string): this {
    return this.with('causationId', causationId);
  }

  /** The actor of the work. The session, if one was set, goes: it was another actor's. */
  as(actor: Buildable<Actor>): this {
    return this.withMany({ actor, session: undefined });
  }

  /** The session of the work, and its actor as the actor of the work. */
  inSession(session: Buildable<Session>): this {
    return this.withMany({ session, actor: undefined });
  }

  ofTenant(tenantId: string): this {
    return this.with('tenantId', tenantId);
  }

  /** Platform staff reading over tenants, as `acrossTenants` would have opened it, without the audit entry. */
  elevatedOver(tenants: TenantElevation['tenants'], reason = 'TEST'): this {
    return this.with('elevation', { reason, tenants });
  }

  from(origin: ExecutionOrigin): this {
    return this.with('origin', origin);
  }

  dueBy(deadline: Date): this {
    return this.with('deadline', deadline);
  }

  inLocale(locale: string): this {
    return this.with('locale', locale);
  }

  withExtensions(extensions: ExecutionContextExtensionValues): this {
    return this.with('extensions', extensions);
  }

  protected defaults(): Defaults<ExecutionContextProps> {
    return {
      correlationId: sequence('correlation'),
      causationId: undefined,
      actor: undefined,
      session: undefined,
      tenantId: undefined,
      elevation: undefined,
      locale: undefined,
      deadline: undefined,
      origin: 'test',
      extensions: {},
    };
  }

  protected construct(props: ExecutionContextProps): ExecutionContext {
    const { causationId, actor, session, tenantId, elevation, locale, deadline, ...required } = props;

    return executionContext({
      ...required,
      actor: actor ?? session?.actor ?? resolve(aTestUser),
      ...(causationId === undefined ? {} : { causationId }),
      ...(session === undefined ? {} : { session }),
      ...(tenantId === undefined ? {} : { tenantId }),
      ...(elevation === undefined ? {} : { elevation }),
      ...(locale === undefined ? {} : { locale }),
      ...(deadline === undefined ? {} : { deadline }),
    });
  }
}
