import { DECLARED_ROLES, type DeclaredRole } from './declared-role';

/**
 * The role a source plays by its suffix and its folder, or undefined when it plays none. The path
 * is relative to its context and read without its module, `application/commands/issue-invoice/issue-invoice.handler.ts`;
 * a declaration file and a spec play no role.
 */
export function declaredRoleAt(file: string): DeclaredRole | undefined {
  if (!file.endsWith('.ts') || file.endsWith('.d.ts') || file.endsWith('.spec.ts')) {
    return undefined;
  }

  const stem = file.slice(0, -'.ts'.length);

  return DECLARED_ROLES.find(
    (role) => stem.endsWith(`.${role.suffix}`) && role.folders.some((folder) => file.startsWith(`${folder}/`)),
  );
}
