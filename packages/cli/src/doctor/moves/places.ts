import type { ProjectFiles } from './project-files';

/** Where a project still writes the form a move replaces. */
export type Places = (project: ProjectFiles) => string[];
