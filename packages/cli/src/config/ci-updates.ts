/**
 * What opens the pull or merge requests that update the dependencies, one robot per project:
 * `platform`, the one of the platform where it has one (Dependabot when the pipeline is GitHub
 * alone) and Renovate anywhere else, since GitLab has none of its own and Renovate serves both
 * platforms; `renovate`, Renovate whatever the platform (`--ci-updates`, `ci.updates` of the config).
 */
export const CI_UPDATES = ['platform', 'renovate'] as const;

export type CiUpdates = (typeof CI_UPDATES)[number];
