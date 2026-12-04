import type { Config } from '../config';
import { isPipelineDefinition } from './is-pipeline-definition';
import { TEAM_LISTS } from './team-lists';

/**
 * Whether `init` writes this file once and leaves it to the team from then on, `--force` included:
 * the README, the guides of the agents, the entry point and the pipeline definitions, which a team
 * edits from its first day, the journal of the migrations and the tables the tests keep their rows
 * of. The kit cannot tell an edited one from one it wrote, so it never rewrites one that exists.
 */
export function isTeamFile(config: Pick<Config, 'sourceRoot'>, target: string): boolean {
  return (
    ['README.md', 'AGENTS.md', 'CLAUDE.md', `${config.sourceRoot}/main.ts`, ...TEAM_LISTS].includes(target) ||
    isPipelineDefinition(target)
  );
}
