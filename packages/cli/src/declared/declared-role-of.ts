import { declaredRoleAt, type DeclaredRole } from '@ddd-ts-kit/architecture';
import { moduleSplit } from '../model-modules';

/**
 * The role of a source given relative to its context, or undefined when the file plays none.
 * `modules` are the modules of the model the context declares, in which the file may sit; none
 * for a path already read without its module.
 */
export function declaredRoleOf(inModule: string, modules: readonly string[]): DeclaredRole | undefined {
  return declaredRoleAt(moduleSplit(inModule, modules).path);
}
