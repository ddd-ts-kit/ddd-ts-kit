import { RULE_DESCRIPTIONS } from '@ddd-ts-kit/architecture';
import { onKitContainer } from '../../config';
import { declaredRoleOf } from '../../declared';
import { classesOf } from '../declarations/classes-of';
import type { Finding } from '../model/finding';
import type { Project, ProjectFacts } from '../model/project';
import type { FileRule } from '../model/rule';
import type { SourceFile } from '../model/source-file';
import { inContext } from '../support/in-context';
import { inLayer } from '../support/in-layer';
import { isDeclaredStyle } from '../support/is-declared-style';
import { pathInContext } from '../support/path-in-context';
import { perFile } from '../support/per-file';
import { sourceDeclaring } from '../support/source-declaring';
import { exportedClass } from '../text/exported-class';
import { firstArgument } from '../text/first-argument';
import { statementEnd } from '../text/statement-end';
import { WITHOUT_MODULE } from '../../model-modules';

const REGISTRATION = /\.\s*(command|query)\s*\(\s*([A-Z][\w$]*)\s*\)/g;
const DECLARATION = /\.\s*(?:requires|public)\s*\(/;
const DEFINE_ROUTE = /(?<![\w$.])defineRoute\s*(?:<[^<>()]*>)?\s*\(/g;
const SECURITY = /(?<![\w$.])security\s*[:,}]/;
const MAP_ENTRY = /(?<![\w$.])(?:requires|publicUseCase)\s*\(\s*([\w$]+)/g;
const USE_CASE_FILE = /\.(command|query)\.ts$/;
const ACCESS_DECORATORS = ['Requires', 'Public'];

const DECORATOR_FIX =
  "Put @Requires(<context>Permissions['<permission>']) above the class, or @Public() when anybody may send it, both imported from @ddd-ts-kit/kernel/declarations: nothing is reachable by default.";

const SECURITY_FIX =
  "Add `security: ['bearer']` (the schemes the route accepts) to the definition given to defineRoute, or `security: false` when the route is public on purpose.";

export const authzDeclared: FileRule = {
  id: 'authz/declared',
  description: RULE_DESCRIPTIONS['authz/declared'],
  severity: 'error',
  doc: {
    why: 'A use case nobody thought about is reachable by everybody. Declaring the permission next to the registration, or declaring the use case public, makes the decision visible in review and lets the bus middleware refuse everything else. The same holds for a route: its security is part of the contract, not a default. The route type enforces it already (`defineRoute` does not compile without `security` and refuses an empty list); this rule stays as the net for a definition built loosely, from an untyped object or a cast. On a message class, @Requires(...) or @Public() of @ddd-ts-kit/kernel/declarations is the declaration, in any project; in the declared style there is no registration to read, so a command or query class carrying neither is reported.',
    bad: `builder.command(VoidInvoiceCommand).handledBy(VoidInvoiceHandler, [InvoiceRepository]);
defineRoute({ method: 'POST', path: '/invoices/:id/void' }, handler);
// application/commands/void-invoice/void-invoice.command.ts, declared style
export class VoidInvoiceCommand extends AuthorizedCommand<void> {}`,
    good: `builder.command(VoidInvoiceCommand).requires(billingPermissions['invoice.void']).handledBy(VoidInvoiceHandler, [InvoiceRepository]);
builder.query(GetCatalogQuery).public().handledBy(GetCatalogHandler, [CatalogReader]);
defineRoute({ method: 'POST', path: '/invoices/:id/void', security: ['bearer'] }, handler);
// application/commands/void-invoice/void-invoice.command.ts, declared style
@Requires(billingPermissions['invoice.void'])
export class VoidInvoiceCommand extends AuthorizedCommand<void> {}`,
  },
  scope: 'file',
  judge(file, project) {
    return [
      ...undeclaredRegistrations(file, project),
      ...undeclaredMessages(file, project),
      ...routesWithoutSecurity(file),
      ...unguardedControllers(file),
    ];
  },
  /** Modules wired by hand list their use cases in an authorization map: every command and query has to be in it. */
  acrossProject(project) {
    if (onKitContainer(project.config) || isDeclaredStyle(project)) {
      return [];
    }

    const declared = declaredUseCases(project);

    return perFile(project, this.id, (file) => missingFromTheMap(file, declared, project));
  },
};

function undeclaredRegistrations(file: SourceFile, project: ProjectFacts): Finding[] {
  if (!inContext(file.location) || file.location.layer !== 'module') {
    return [];
  }

  const { code } = file.scan;
  const registrations = [...code.matchAll(REGISTRATION)];

  return registrations.flatMap((match, index) => {
    const [, kind = '', name = ''] = match;
    const next = registrations[index + 1]?.index ?? code.length;

    if (DECLARATION.test(code.slice(match.index, Math.min(next, statementEnd(code, match.index))))) {
      return [];
    }

    const declaring = sourceDeclaring(project, file, name);

    if (declaresItsAccess(declaring, name)) {
      return [];
    }

    const fix = `Chain .requires(<context>Permissions['<permission>']) or .public() between .${kind}(${name}) and .handledBy(...): nothing is reachable by default.`;

    return [
      {
        line: file.scan.lineAt(match.index),
        message: `The ${kind} ${name} is registered without saying who may send it.`,
        fix,
        subjects: declaring.path === file.path ? [] : [declaring.path],
      },
    ];
  });
}

/** `@Requires(...)` or `@Public()` on the message class is the declaration, whoever registers the message. */
function declaresItsAccess(file: SourceFile, name: string): boolean {
  const message = classesOf(file.scan).find((candidate) => candidate.name === name);

  return message?.decorations.some((decoration) => ACCESS_DECORATORS.includes(decoration.name)) === true;
}

/** In the declared style there is no registration to read: the exported class of a command or query file says who may send it. */
function undeclaredMessages(file: SourceFile, project: ProjectFacts): Finding[] {
  const role =
    isDeclaredStyle(project) && !file.isTest
      ? declaredRoleOf(pathInContext(project, file) ?? '', WITHOUT_MODULE)
      : undefined;

  const message = classesOf(file.scan).find((candidate) => candidate.exported);

  if (role === undefined || message === undefined || !['command', 'query'].includes(role.suffix)) {
    return [];
  }

  if (message.decorations.some((decoration) => ACCESS_DECORATORS.includes(decoration.name))) {
    return [];
  }

  return [
    {
      line: message.line,
      message: `The ${role.suffix} ${message.name} declares no permission and is not declared public.`,
      fix: DECORATOR_FIX,
    },
  ];
}

function routesWithoutSecurity(file: SourceFile): Finding[] {
  const here = inLayer(file, 'presentation');

  if (here?.inside[0] !== 'http' || !/\.(?:route|controller)\.ts$/.test(file.path)) {
    return [];
  }

  const { code } = file.scan;

  return [...code.matchAll(DEFINE_ROUTE)].flatMap((match) => {
    const definition = firstArgument(code, match.index + match[0].length).trim();

    // A definition built elsewhere or by spreading cannot be read here.
    if (!definition.startsWith('{') || definition.includes('...') || SECURITY.test(definition)) {
      return [];
    }

    return [
      { line: file.scan.lineAt(match.index), message: 'The route does not declare its security.', fix: SECURITY_FIX },
    ];
  });
}

const CONTROLLER = /@Controller\s*\(/g;
const ACCESS = /(?<![\w$.])(?:group|guards)\s*[:,}]/;

/** A controller of the kit names its route group or its own guards: a route is never open by omission. */
function unguardedControllers(file: SourceFile): Finding[] {
  const { code } = file.scan;

  const ofTheKit = file.scan.imports.some(({ specifier }) => specifier === '@ddd-ts-kit/http');

  if (file.isTest || !file.path.endsWith('.controller.ts') || !ofTheKit) {
    return [];
  }

  return [...code.matchAll(CONTROLLER)].flatMap((match) => {
    const declaration = firstArgument(code, match.index + match[0].length).trim();

    if (!declaration.startsWith('{') || declaration.includes('...') || ACCESS.test(declaration)) {
      return [];
    }

    return [
      {
        line: file.scan.lineAt(match.index),
        message: 'The controller names no route group and no guard: nothing says who may call its route.',
        fix: 'Add `group: <Name>Routes` (a class carrying @RouteGroup, whose guards stand before the controller), or `guards: [Public]` when anybody may call the route on purpose.',
      },
    ];
  });
}

/** Per context, the classes named by `requires(X, ...)` or `publicUseCase(X)` in its module file or its authorization folder. */
function declaredUseCases(project: Project): ReadonlyMap<string, ReadonlySet<string>> {
  const declared = new Map<string, Set<string>>();

  for (const file of project.files) {
    const { location } = file;

    if (!isAuthorizationMapFile(file) || !inContext(location)) {
      continue;
    }

    const names = declared.get(location.context) ?? new Set<string>();

    for (const match of file.scan.code.matchAll(MAP_ENTRY)) {
      names.add(match[1] ?? '');
    }

    declared.set(location.context, names);
  }

  return declared;
}

function missingFromTheMap(
  file: SourceFile,
  declared: ReadonlyMap<string, ReadonlySet<string>>,
  project: Project,
): Finding[] {
  const here = inLayer(file, 'application');
  const kind = USE_CASE_FILE.exec(file.path)?.[1];

  if (here === undefined || kind === undefined || !isUseCaseFolder(here.inside, kind)) {
    return [];
  }

  const useCase = exportedClass(file);

  if (
    useCase === undefined ||
    declared.get(here.context)?.has(useCase.name) === true ||
    declaresItsAccess(file, useCase.name)
  ) {
    return [];
  }

  return [
    {
      line: useCase.line,
      message: `The ${kind} ${useCase.name} declares no permission and is not declared public.`,
      fix: `Add requires(${useCase.name}, <context>Permissions['<permission>']) or publicUseCase(${useCase.name}) to the authorization entries of ${here.context}.module.ts (or of a file in application/authorization/).`,
      subjects: authorizationMapFiles(project, here.context).map(({ path }) => path),
    },
  ];
}

/** `commands/<use-case>/<file>` for a command, `queries/<use-case>/<file>` for a query. */
function isUseCaseFolder(inside: readonly string[], kind: string): boolean {
  return inside.length === 3 && inside[0] === (kind === 'command' ? 'commands' : 'queries');
}

/** The module file of a context and the files of its authorization folder: where the use cases are declared in a module wired by hand. */
function isAuthorizationMapFile(file: SourceFile): boolean {
  const { location } = file;

  return (
    inContext(location) &&
    !file.isTest &&
    (location.layer === 'module' || (location.layer === 'application' && location.inside[0] === 'authorization'))
  );
}

function authorizationMapFiles(project: Project, context: string): SourceFile[] {
  return project.files.filter(
    (file) => isAuthorizationMapFile(file) && inContext(file.location) && file.location.context === context,
  );
}
