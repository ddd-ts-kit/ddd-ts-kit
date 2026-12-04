import { declaredRoleAt, type DeclaredRole } from '@ddd-ts-kit/architecture';
import type { LintedFile } from '../../project/linted-file';

/** The role a production file of a context plays by its suffix and folder, whatever the style of the project. */
export function declaredRoleOf(file: LintedFile): DeclaredRole | undefined {
  const { location } = file;

  return location.area === 'context' && !file.isTest
    ? declaredRoleAt([location.layer, ...location.inside].join('/'))
    : undefined;
}
