import { isAnonymous } from '@ddd-ts-kit/kernel/application';
import { UnauthorizedError } from '../../error/unauthorized-error';
import type { GuardAdmission } from '../guard-admission';
import type { Guard } from '../guard';

/**
 * Lets through every caller the application authenticated, whoever it is; answers 401 to the
 * anonymous one, before its request is read.
 */
export const Authenticated: Guard = {
  documents: { errors: ['UNAUTHORIZED'] },
  admit: refuseAnonymous,
  check: refuseAnonymous,
};

function refuseAnonymous({ actor }: GuardAdmission): void {
  if (isAnonymous(actor)) {
    throw new UnauthorizedError('Authentication is required');
  }
}
