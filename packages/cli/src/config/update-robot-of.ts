import type { CiUpdates } from './ci-updates';

/** The robot a project gets: Dependabot only where the pipeline is GitHub alone and nothing asks for Renovate. */
export function updateRobotOf(ci: string, updates: CiUpdates): 'dependabot' | 'renovate' {
  return ci === 'github' && updates === 'platform' ? 'dependabot' : 'renovate';
}
