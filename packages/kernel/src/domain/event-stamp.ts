/**
 * Which event a state was last changed by: the row of a read model, or what an aggregate or a
 * value object keeps of the last fact it heard, to refuse an older one (`isNewer`). Stamps are
 * ordered by `version` when they carry one (a counter the upstream gives per key), else by the
 * instant the event occurred, the event id deciding between two events of the same instant. The
 * stamps of one key should all carry a version, or none: between one of each, the instants decide,
 * and the order of three such stamps may depend on the order they are compared in. A `type`, so
 * that a value object can hold it.
 */
export type EventStamp = {
  readonly eventId: string;
  readonly occurredAt: Date;
  readonly version?: number;
};
