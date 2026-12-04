import { specifierOf } from '../alias';
import { toName } from '../naming';
import type { Migration } from './migration';
import { planContext, type ContextPlan, type PlannedController } from './plan-context';
import { renderController } from './render-controller';

/** The roles a file may play in the folder of a controller: what `naming/suffix` accepts there. */
const ROLES = ['params', 'query', 'headers', 'body', 'accepted', 'answer', 'line'];

/** Turns the function routes of one context into controllers, their files moved; nothing is written when one route blocks. */
export function migrateContext(migration: Migration, context: string): boolean {
  const plan = planContext(migration, context);

  if (plan === undefined) {
    return false;
  }

  writeGroups(migration, plan);

  for (const controller of plan.controllers) {
    writeController(migration, plan, controller);
    moveSpec(migration, controller);
  }

  moveSchemas(migration, plan);

  return true;
}

function writeGroups({ draft }: Migration, { http, groups }: ContextPlan): void {
  for (const group of groups.values()) {
    const options = [
      ...(group.prefix === '' ? [] : [`prefix: '${group.prefix}'`]),
      `tags: [${group.tags.map((tag) => `'${tag}'`).join(', ')}]`,
      'guards: [Authenticated]',
      ...(group.errors.length === 0 ? [] : ['errors: [KitCodes.Forbidden]']),
    ];

    const kit = group.errors.length === 0 ? '' : "import { KitCodes } from '@ddd-ts-kit/kernel/application';\n";

    draft.write(
      `${http}/${group.kebab}.routes.ts`,
      `import { Authenticated, RouteGroup } from '@ddd-ts-kit/http';\n${kit}\n@RouteGroup({ ${options.join(', ')} })\nexport class ${group.className} {}\n`,
    );
  }
}

function writeController(migration: Migration, plan: ContextPlan, controller: PlannedController): void {
  const { draft, config, renamed, moved } = migration;
  const { route, types, body, resource, isPublic, http } = controller;
  const group = isPublic ? undefined : plan.groups.get(resource);
  const target = `${http}/${resource}/${route.kebab}/${route.kebab}.controller.ts`;

  const groupImport =
    group === undefined
      ? ''
      : `import { ${group.className} } from '${specifierOf(config, `${plan.http}/${group.kebab}.routes.ts`)}';`;

  draft.write(target, renderController({ route, types, group, body, groupImport }));
  draft.remove(route.file);
  renamed.set(route.file, target);
  moved.push(`${route.kebab}.route.ts -> ${resource}/${route.kebab}/${route.kebab}.controller.ts`);
}

/**
 * A schema file named after a route of its folder follows it, under the role its name ends with;
 * any other is shared, under the name it had, in the shared folder of the context.
 */
function moveSchemas({ ws, draft, renamed }: Migration, plan: ContextPlan): void {
  const byLength = [...plan.controllers].sort((left, right) => right.route.kebab.length - left.route.kebab.length);
  const folders = [...new Set([plan.http, ...plan.controllers.map(({ http }) => http)])];

  for (const http of folders) {
    for (const name of ws.list(http).filter((file) => file.endsWith('.dto.ts'))) {
      const stem = name.replace(/\.dto\.ts$/, '');

      const owner = byLength.find(
        ({ route, http: own }) =>
          own === http && ROLES.includes(stem.slice(route.kebab.length + 1)) && stem.startsWith(`${route.kebab}-`),
      );

      const target =
        owner === undefined
          ? `${plan.http}/shared/${name}`
          : `${http}/${owner.resource}/${owner.route.kebab}/${owner.route.kebab}.${stem.slice(owner.route.kebab.length + 1)}.ts`;

      draft.write(target, ws.read(`${http}/${name}`) ?? '');
      draft.remove(`${http}/${name}`);
      renamed.set(`${http}/${name}`, target);
    }
  }
}

/**
 * The spec of the route becomes the spec of the controller. Sent through `routeOf`, the controller
 * stands behind the guards of its group, which the authenticated caller of `routeOf` passes, and
 * nothing else of the spec is rewritten; a spec written before `routeOf` runs it alone, its guards
 * having their own specs.
 */
function moveSpec({ ws, draft }: Migration, { route, unit }: PlannedController): void {
  const source = ws.read(`${unit}/${route.kebab}.route.spec.ts`);
  const factory = `${toName(route.kebab).camel}Route`;

  if (source === undefined) {
    return;
  }

  const sent = source
    .replaceAll(
      new RegExp(String.raw`\brouteOf\(${factory}\(([^()]*)\)`, 'g'),
      `routeOf(new ${route.pascal}Controller($1)`,
    )
    .replace(new RegExp(String.raw`import \{ ${factory} \}`), `import { ${route.pascal}Controller }`);

  const rewritten = /\brouteOf\(/.test(source) ? sent : executedAlone(sent, factory, route.pascal);

  draft.write(`${unit}/${route.kebab}.controller.spec.ts`, rewritten);
  draft.remove(`${unit}/${route.kebab}.route.spec.ts`);
}

/** A spec written before `routeOf` calls `executeRoute` with the route: it runs the controller without its guards. */
function executedAlone(source: string, factory: string, pascal: string): string {
  const executed = source.replaceAll(
    new RegExp(String.raw`\b${factory}\(([^()]*)\)`, 'g'),
    `controllerRoute(new ${pascal}Controller($1), { guards: 'skip' })`,
  );

  return executed === source
    ? source
    : executed.replace(
        /import \{([^}]*)\} from '@ddd-ts-kit\/http';/,
        (_all, names: string) => `import { controllerRoute,${names}} from '@ddd-ts-kit/http';`,
      );
}
