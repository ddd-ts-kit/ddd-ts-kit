/** The plan written as one file, the layout before the plan of each story had a file of its own: read as before. */
export const SLICES_FILE = 'docs/architecture/slices.md';

/** The folder of the plan of each story or milestone, `<code>.md`, under the header of `SLICES_FILE`. */
export const STORY_PLANS = 'docs/architecture/slices';

/** Where `story-check` moves the plan of a story it closes: read only by the commands that resolve an id. */
export const ARCHIVED_PLANS = `${STORY_PLANS}/archive`;

/** The files of the plan as a message names them. */
export const THE_PLAN = `${STORY_PLANS}/<code>.md (or ${SLICES_FILE})`;
