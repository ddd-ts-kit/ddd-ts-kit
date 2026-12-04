import { EVENT_CONSTRUCTOR_CASES } from './event-constructor-cases';
import { LOADED_VERSION_CASES } from './loaded-version-cases';
import { RECORDED_EVENTS_CASES } from './recorded-events-cases';
import type { RewriteCases } from './rewrite-cases';

/** Each move `apply-moves` knows a rewrite for, by its name in the table of the upgrade moves. */
export const APPLY_MOVES_CASES: Readonly<Record<string, RewriteCases>> = {
  'aggregate-version': LOADED_VERSION_CASES,
  'recorded-events': RECORDED_EVENTS_CASES,
  'domain-event-constructor': EVENT_CONSTRUCTOR_CASES,
};
