import type { TSESLint } from '@typescript-eslint/utils';
import { REVIEWED_RULES } from './reviewed-rules';

type ConfigArray = TSESLint.FlatConfig.ConfigArray;

/** Sets of typescript-eslint without the rules the kit has not read yet: an update of theirs never adds one to a project. */
export function onlyReviewed(presets: ConfigArray): ConfigArray {
  return presets.map((preset) =>
    preset.rules === undefined
      ? preset
      : {
          ...preset,
          rules: Object.fromEntries(Object.entries(preset.rules).filter(([name]) => REVIEWED_RULES.has(name))),
        },
  );
}
