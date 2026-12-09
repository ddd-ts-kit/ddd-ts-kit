import { UPDATE_ROBOT_FILES, updateRobotOf, type Config } from '../../config';
import type { InitFile } from './init-file';
import { when } from './when';

const GITHUB: readonly InitFile[] = [
  ['.github/workflows/ci.yml', 'pipeline/github/workflows/ci.yml.tpl'],
  // What every job starts with: Node, then the dependencies, installed once per lockfile and restored after.
  ['.github/actions/setup/action.yml', 'pipeline/github/actions/setup/action.yml.tpl'],
  // The database of the specs, started in a step that retries the pull instead of a service container.
  ['.github/scripts/start-postgres.sh', 'pipeline/github/scripts/start-postgres.sh'],
  ['.github/workflows/pr-title.yml', 'pipeline/github/workflows/pr-title.yml'],
  ['.github/branch-protection.md', 'pipeline/github/branch-protection.md'],
  // The environment of the Copilot cloud agent: Node and the dependencies, before it starts.
  ['.github/workflows/copilot-setup-steps.yml', 'pipeline/github/workflows/copilot-setup-steps.yml'],
];

const GITLAB: readonly InitFile[] = [
  ['.gitlab-ci.yml', 'pipeline/gitlab/gitlab-ci.yml.tpl'],
  ['.gitlab/merge-request-settings.md', 'pipeline/gitlab/merge-request-settings.md'],
];

/** Opt-in (`--ci-extras codeql`): code scanning is free on a public repository and needs GitHub Code Security on a private one. */
const CODEQL: readonly InitFile[] = [['.github/workflows/codeql.yml', 'pipeline/github/workflows/codeql.yml']];

/** Opt-in (`--ci-extras claude-review`): a review of each pull request by Claude Code, a comment that neither approves nor blocks; API tokens on every run. */
const CLAUDE_REVIEW: readonly InitFile[] = [
  ['.github/workflows/claude-review.yml', 'pipeline/github/workflows/claude-review.yml'],
];

/** Opt-in (`--ci-extras claude-triage`): a three-line triage of a failed CI run, read-only, on the job summary and the pull request. */
const CLAUDE_TRIAGE: readonly InitFile[] = [
  ['.github/workflows/claude-triage.yml', 'pipeline/github/workflows/claude-triage.yml'],
];

/** Opt-in (`--ci-extras intent-to-spec`): the headless design pass of the story skill on each intent a merge accepts; API tokens per accepted intent. */
const INTENT_TO_SPEC: readonly InitFile[] = [
  ['.github/workflows/intent-to-spec.yml', 'pipeline/github/workflows/intent-to-spec.yml'],
];

/** The same two jobs for GitLab, in one file `.gitlab-ci.yml` includes; each job written when its extra is asked for. */
const CLAUDE_GITLAB: readonly InitFile[] = [
  ['.gitlab/claude-review.gitlab-ci.yml', 'pipeline/gitlab/claude-review.gitlab-ci.yml.tpl'],
];

/** One robot updates the dependencies: Dependabot, native to GitHub, or Renovate, which serves both platforms. */
const UPDATE_ROBOTS: Readonly<Record<ReturnType<typeof updateRobotOf>, InitFile>> = {
  dependabot: [UPDATE_ROBOT_FILES.dependabot, 'pipeline/github/dependabot.yml'],
  renovate: [UPDATE_ROBOT_FILES.renovate, 'pipeline/renovate.json'],
};

/** The pipeline of the chosen platform, and the robot that updates its dependencies (`--ci-updates`). */
export function pipelineFiles(config: Config): InitFile[] {
  const { ci } = config.stack;

  if (ci === 'none') {
    return [];
  }

  return [
    UPDATE_ROBOTS[updateRobotOf(ci, config.ci.updates)],
    ...when(ci !== 'gitlab', GITHUB),
    ...when(ci !== 'gitlab' && config.ci.extras.includes('codeql'), CODEQL),
    ...when(ci !== 'gitlab' && config.ci.extras.includes('claude-review'), CLAUDE_REVIEW),
    ...when(ci !== 'gitlab' && config.ci.extras.includes('claude-triage'), CLAUDE_TRIAGE),
    ...when(ci !== 'gitlab' && config.ci.extras.includes('intent-to-spec'), INTENT_TO_SPEC),
    ...when(ci !== 'github', GITLAB),
    ...when(ci !== 'github' && hasClaudeExtra(config), CLAUDE_GITLAB),
  ];
}

function hasClaudeExtra(config: Config): boolean {
  return config.ci.extras.includes('claude-review') || config.ci.extras.includes('claude-triage');
}
