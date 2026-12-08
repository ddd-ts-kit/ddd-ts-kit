/** A fact of the project that suggests a boundary deserves a second look: a prompt to look, never a failure. */
export interface BoundarySignal {
  readonly kind: 'many-events' | 'event-cycle' | 'shared-kernel' | 'plan-rows';
  /** What the signal is about: a pair of contexts, the contexts of a cycle, the shared kernel, one context. */
  readonly subject: string;
  /** The contexts the fact names. */
  readonly contexts: readonly string[];
  /** The fact, with its numbers. */
  readonly fact: string;
  /** The skill of the plugin to open with the owner of the boundary. */
  readonly skill: 'bounded-contexts' | 'context-map';
}
