export type { AliasRoot } from './alias/alias-root';
export { aliasRoots } from './alias/alias-roots';
export { FIXED_ALIAS_ROOTS } from './alias/fixed-alias-roots';
export { neighbourSuffix } from './alias/neighbour-suffix';
export { specifierSuffix } from './alias/specifier-suffix';
export { toAlias } from './alias/to-alias';
export type {
  BusinessNames,
  Config,
  ContextConfig,
  Limits,
  ModuleConfig,
  OnePerFile,
  OnePerFileAllowance,
  SdkConfig,
  Upstream,
} from './config/config';
export { defaultAllowedPackages } from './config/default-allowed-packages';
export { DEFAULT_IMPORT_ALIAS } from './config/default-import-alias';
export { DEFAULT_SDK_NAME } from './config/default-sdk-name';
export { directoriesOf } from './config/directories-of';
export { FUNCTION_LINES_CEILING } from './config/function-lines-ceiling';
export { insideDefaultsOf } from './config/inside-defaults-of';
export { leavesProject } from './config/leaves-project';
export { normalizedDirectory } from './config/normalized-directory';
export { parseConfig } from './config/parse-config';
export { parseOnePerFile } from './config/parse-one-per-file';
export { PROJECT_DIRECTORIES, type ProjectDirectory } from './config/project-directories';
export type { RuleSetting } from './config/rule-setting';
export { SEVERITIES, type Severity } from './config/severities';
export {
  ASSEMBLIES,
  DEPENDENCY_STATEMENTS,
  LITERAL_FORMS,
  REFUSAL_FORMS,
  SCHEMA_FORMS,
  STYLES,
  VALIDATION_STACKS,
  VALUE_FORMS,
  type Stack,
  type ValidationStack,
} from './config/stack';
export { CODES_FILE, CONTEXT_FILES, PERMISSIONS_FILE, type ContextFile } from './context-files/context-file';
export { earlierPlaceOf } from './context-files/earlier-place-of';
export { declaredModules } from './modules/declared-modules';
export { moduleFileOf } from './modules/module-file-of';
export {
  CONTEXT_FOLDERS,
  MODULE_LAYERS,
  MODULE_TEST_FOLDERS,
  SHARED_FOLDER,
  SHARED_FOLDERS,
  TEST_FOLDER,
} from './modules/module-layers';
export { moduleOfModuleFile } from './modules/module-of-module-file';
export { moduleSplit, type ModuleSplit } from './modules/module-split';
export {
  DECLARATION_DECORATORS,
  DECLARED_ROLES,
  DECORATOR_ENTRIES,
  DISCOVERED_SUFFIXES,
  EDGE_SUFFIXES,
  type DeclaredRole,
} from './declarations/declared-role';
export { declaredRoleAt } from './declarations/declared-role-at';
export { isPastFact } from './naming/is-past-fact';
export { isPastWord } from './naming/is-past-word';
export type { ContextLocation } from './project/context-location';
export { describeTarget } from './project/describe-target';
export type { ImportTarget } from './project/import-target';
export { isTestFile } from './project/is-test-file';
export { isUnder } from './project/is-under';
export type { Layer } from './project/layer';
export { locate } from './project/locate';
export type { Location } from './project/location';
export { resolveImport } from './project/resolve-import';
export { forbiddenCall } from './purity/forbidden-call';
export { forbiddenConstruction } from './purity/forbidden-construction';
export { forbiddenMember } from './purity/forbidden-member';
export { forbiddenNamedImport } from './purity/forbidden-named-import';
export { GLOBAL_OBJECTS } from './purity/global-objects';
export type { PurityTable } from './purity/purity-table';
export { PURITY_TABLES } from './purity/purity-tables';
export { RULE_DESCRIPTIONS, type DescribedRuleId } from './rules/rule-descriptions';
export { isBackgroundJobFile } from './roles/is-background-job-file';
export { isJobFile } from './roles/is-job-file';
export { JAVASCRIPT_GLOBALS } from './language/javascript-globals';
export type { InnerLayer } from './layers/entries-outside';
export { outerEntries } from './layers/outer-entries';
export { outerEntry } from './layers/outer-entry';
export { isModelFile } from './roles/is-model-file';
export { isOutsidePlace } from './roles/is-outside-place';
export { isPortFile } from './roles/is-port-file';
export { isValueObjectFile } from './roles/is-value-object-file';
export { BOUNDARY_NAMES } from './standard/boundary-names';
export { parallelNames } from './standard/parallel-names';
export { standardNamesIn } from './standard/standard-names-in';
export { toPosix } from './project/to-posix';
