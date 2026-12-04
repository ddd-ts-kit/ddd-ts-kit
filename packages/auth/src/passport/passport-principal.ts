import { anonymousSession, isActor, type Actor, type Session } from '@ddd-ts-kit/kernel/application';
import { sessionOf } from '../authentication/session-of';
import { InvalidCredentialError } from '../errors/invalid-credential-error';
import type { PassportPrincipalOptions } from './passport-principal-options';
import type { PassportStrategyLike } from './passport-strategy-like';
import { runStrategy } from './run-strategy';

const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * The `resolvePrincipal` option of @ddd-ts-kit/http, from a strategy of Passport: the strategy
 * authenticates the request at the boundary, and the pipeline of the kit, its guards and the
 * permissions of the use cases decide what the caller may do, as with any authenticator. It fails
 * closed: a credential the strategy refuses is a 401, whose reason is the code the strategy failed
 * with (`fail({ message: 'NO_EXPIRY' })`, a code in upper snake case), else `refused-by-strategy`,
 * since the message of a library is not a code; an error of the strategy or a strategy that
 * redirects (a sign-in flow, not the authentication of a call) refuses the request, and so does
 * an `actorOf` that answers no actor for the user the strategy let through; only a request
 * without credential, or one the strategy passes, goes on anonymous.
 *
 * Takes the strategy, or a function that answers it when the container that builds it, Nest's,
 * has started.
 */
export function passportPrincipal(
  strategy: PassportStrategyLike | (() => PassportStrategyLike),
  options: PassportPrincipalOptions,
): (raw: unknown) => Promise<Session> {
  const { actorOf, presented = hasAuthorization, timeoutMs = DEFAULT_TIMEOUT_MS } = options;

  return async (raw) => {
    const outcome = await runStrategy(typeof strategy === 'function' ? strategy() : strategy, raw, timeoutMs);

    switch (outcome.kind) {
      case 'success':
        return sessionOf(authenticated(await actorOf(outcome.user, outcome.info)));
      case 'fail':
        if (presented(raw)) {
          throw new InvalidCredentialError(reasonOf(outcome.challenge));
        }

        return anonymousSession();
      case 'pass':
        return anonymousSession();
      case 'error':
        throw outcome.error;
      case 'redirect':
        throw new Error(
          'The strategy of Passport redirects: it is a sign-in flow, which the platform serves, not the authentication of a call.',
        );
    }
  };
}

/** The contract of `actorOf`, held: a user the strategy authenticated is never read as nobody. */
function authenticated(actor: unknown): Actor {
  if (!isActor(actor)) {
    throw new Error(
      'actorOf answered no actor for a user the strategy of Passport authenticated: it answers an actor whole (id, type, roles, attributes), or throws InvalidCredentialError for a user it refuses.',
    );
  }

  return actor;
}

const REASON_CODE = /^[A-Z][A-Z0-9_]*$/;

/** The code the strategy failed with, when its info carries one as its message; a message of a library is not a code. */
function reasonOf(challenge: unknown): string {
  const message: unknown =
    typeof challenge === 'object' && challenge !== null ? Reflect.get(challenge, 'message') : undefined;

  return typeof message === 'string' && REASON_CODE.test(message) ? message : 'refused-by-strategy';
}

/** A header that is there presents a credential, an empty one too: it is refused, never ignored. */
function hasAuthorization(raw: unknown): boolean {
  const headers: unknown = typeof raw === 'object' && raw !== null ? Reflect.get(raw, 'headers') : undefined;

  const authorization: unknown =
    typeof headers === 'object' && headers !== null ? Reflect.get(headers, 'authorization') : undefined;

  return typeof authorization === 'string';
}
