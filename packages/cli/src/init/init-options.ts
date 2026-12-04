import type { StackOptions } from './stack/resolve-stack';

export interface InitOptions extends StackOptions {
  /** `<name>:<classification>` entries. */
  readonly contexts: readonly string[];
  /** Presets of the kit, each written into the context of its name (declared by the preset when no `--context` names it). */
  readonly presets?: readonly string[];
  readonly dryRun: boolean;
  /** This very command, as the person runs it again outside the sandbox that kept files from being written. */
  readonly rerun?: string;
}
