import { TenantBoundAuthorizer, type Authenticator, type Authorizer, type OnDecision } from '@ddd-ts-kit/auth';
import { authorizationModule } from '@ddd-ts-kit/auth/di';
import { RelationTupleStore } from '@ddd-ts-kit/auth/rebac';
import type { ContextModule } from '@ddd-ts-kit/di';
import { accessPolicies } from '@/platform/auth/authorization/access-policies';
import { createAuthorizer } from '@/platform/auth/authorization/create-authorizer';
import { resourceOf } from '@/platform/auth/relationships/resource-of';

/**
 * Binds `Authorizer`, the guard both buses ask before any handler, the `Access` of the policies and
 * the `Authenticator` of the HTTP boundary; `onDecision` is told every decision, allowed or refused.
 * The authorizer reads the relation tuple store the platform module binds, the one the adapters write to.
 */
export function authorization(onDecision: OnDecision, authenticator: Authenticator): ContextModule {
  return authorizationModule({
    authorizer: (resolve) => tenantBound(createAuthorizer(resolve(RelationTupleStore))),
    authenticator,
    policies: accessPolicies,
    resourceOf,
    onDecision,
  });
}

/**
 * The model of create-authorizer.ts held to the networks of the actor: a request that targets a
 * network (`context: { tenantId }` of its requirement) is refused to who does not belong to it,
 * and a list to who does not belong to the network of the work. The repositories keep the rows
 * to that network, so the scope of the model stays as it is. Platform staff name no network and
 * cross none here: they read the trail through an elevation (ADR-0003).
 */
function tenantBound(model: Authorizer): Authorizer {
  return new TenantBoundAuthorizer({ model, rowsConfinedBy: 'stores' });
}
