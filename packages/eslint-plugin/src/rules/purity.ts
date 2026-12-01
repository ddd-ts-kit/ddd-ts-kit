import { PURITY_TABLES } from '@ddd-ts-kit/architecture';
import { purityRule } from '../support/purity/purity-rule';

export const purityNoSystemClock = purityRule(PURITY_TABLES['purity/no-system-clock']);

export const purityNoAmbientRandomness = purityRule(PURITY_TABLES['purity/no-ambient-randomness']);

export const purityNoEnvironment = purityRule(PURITY_TABLES['purity/no-environment']);
