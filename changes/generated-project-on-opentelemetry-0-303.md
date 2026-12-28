**A generated project starts on OpenTelemetry 0.303 and 3.2.** `init` and `generate` write `^0.303.0` for the packages of the SDK whose versions start with 0, `^0.85.0` for the automatic instrumentations and `^3.2.0` for the stable ones, all of one release, where they wrote 0.301, 0.83 and 3.1. The peer ranges of `@ddd-ts-kit/tracing` do not change: a project already on 0.301 goes on as it is.

To move: nothing. A project that wants the new release raises its `@opentelemetry/*` ranges together.
