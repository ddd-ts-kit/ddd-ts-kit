import type { Clock, MetricLabels, Metrics } from '@ddd-ts-kit/kernel/application';
import type { AdviceFactory } from '../aspect/advice-factory';
import type { Aspect } from '../aspect/aspect';
import { defineAspect } from '../aspect/define-aspect';
import type { JoinPoint } from '../aspect/join-point';
import { clockOr } from '../runtime/clock-or';
import { metricsOr } from '../runtime/metrics-or';
import { timeCall } from './time-call';

export interface TimedOptions {
  /** Prefix of the two series: `<name>_duration_ms` and `<name>_total`. Default `dependency_call`. */
  readonly name?: string;
  /** Defaults to the metrics of the aspect runtime. */
  readonly metrics?: Metrics;
  /** Defaults to the clock of the aspect runtime. */
  readonly clock?: Clock;
}

const DEFAULT_NAME = 'dependency_call';

/**
 * Per call: a duration in the histogram `<name>_duration_ms` and one in the counter
 * `<name>_total`, labelled `class`, `method`, `kind`, `context`, `outcome`, and `error_code`
 * on a failure that has one. Labels are names from the code, never values of a call.
 */
export function timed(options: TimedOptions = {}): Aspect {
  return defineAspect(timedAdvice(options));
}

export function timedAdvice(options: TimedOptions = {}): AdviceFactory {
  return (joinPoint) => {
    const labels = subjectLabels(joinPoint);

    return ({ proceed }) =>
      timeCall(
        {
          metrics: metricsOr(options.metrics),
          clock: clockOr(options.clock),
          name: options.name ?? DEFAULT_NAME,
          labels,
        },
        proceed,
      );
  };
}

function subjectLabels(joinPoint: JoinPoint): MetricLabels {
  return {
    class: joinPoint.className,
    method: joinPoint.method,
    kind: joinPoint.kind,
    context: joinPoint.context,
  };
}
