/** The folders whose children are the modules of a project, by the names projects give them. */
export const HOLDS_MODULES: ReadonlySet<string> = new Set([
  'modules',
  'contexts',
  'bounded-contexts',
  'domains',
  'features',
]);
