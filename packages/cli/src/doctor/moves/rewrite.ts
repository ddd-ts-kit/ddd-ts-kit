import type { ProjectSource } from './project-source';

/**
 * One source as a move leaves it. Rule of a rewrite: it writes a former form only where what
 * replaces it is certain, read in the code as `places` reads it, and gives back the text it was
 * handed for anything else: a form it would have to guess stays, and is named.
 */
export type Rewrite = (source: ProjectSource) => string;
