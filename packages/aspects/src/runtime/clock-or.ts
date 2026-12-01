import type { Clock } from '@ddd-ts-kit/kernel/application';
import { SystemClock } from '@ddd-ts-kit/kernel/infrastructure';
import { currentRuntime } from './installed-runtime';

const systemClock = new SystemClock();

export function clockOr(given: Clock | undefined): Clock {
  return given ?? currentRuntime().clock ?? systemClock;
}
