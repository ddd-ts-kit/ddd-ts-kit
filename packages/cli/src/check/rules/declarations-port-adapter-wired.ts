import { isPortFile } from '@ddd-ts-kit/architecture';
import { DECLARED_ROLES, declaredRoleOf } from '../../declared';
import { classesOf } from '../declarations/classes-of';
import { DECLARATIONS_ENTRY } from '../declarations/declarations-entry';
import type { Finding } from '../model/finding';
import type { Project } from '../model/project';
import type { ProjectRule } from '../model/rule';
import type { SourceFile } from '../model/source-file';
import type { ClassShape } from '../structure/class-shape';
import { importedFrom } from '../support/imported-from';
import { escapeRegExp } from '../text/escape-reg-exp';
import { inLayer } from '../support/in-layer';
import { isDeclaredStyle } from '../support/is-declared-style';
import { pathInContext } from '../support/path-in-context';
import { perFile } from '../support/per-file';
import { WITHOUT_MODULE } from '../../model-modules';

/** The decorators that declare a class of infrastructure/: `@Repository`, `@Gateway`, `@Adapter`. */
const ADAPTER_DECORATORS = [
  ...new Set(
    DECLARED_ROLES.filter((role) => role.folders.some((folder) => folder.startsWith('infrastructure'))).flatMap(
      (role) => role.decorators,
    ),
  ),
];

const RULE_ID = 'declarations/port-adapter-wired';

/** A marker the generator leaves in an adapter it writes before the outside system is ready, which `ddd-ts-kit todo` lists. */
const LEFT_TO_DO = /\bTODO\((?:domain|platform)\)/;

interface Implementation {
  readonly shape: ClassShape;
  readonly port: string;
  readonly repository: boolean;
}

export const declarationsPortAdapterWired: ProjectRule = {
  id: RULE_ID,
  description:
    'A class of infrastructure/ that implements a port some class needs is wired: declared with @Repository, @Gateway or @Adapter in the declared style, or imported by the composition root (<context>.module.ts or the <module>/<module>.module.ts of a module of its model, main.ts, apps/, the platform directory). One kept unwired on purpose says so with a suppression that points to a decision record. A file that still carries a TODO(domain) or TODO(platform) of the generator, or whose port no class needs yet, is not judged yet.',
  severity: 'warn',
  doc: {
    why: 'A port is resolved by its class at start-up, so an adapter that nothing binds compiles, passes the contract suite its spec runs, and is only missed when the application starts without it, or keeps an older adapter bound. declarations/role-declared reads a role file by its suffix; a class of infrastructure/ that implements a port in a file without one, with no declaration and no binding in the composition root, is reported by no other rule. An adapter can be kept unwired on purpose (a provider being replaced, one kept for a fallback): a suppression that names a decision record says so, and tells it from a forgotten declaration. A port no class needs yet is not judged: no file outside the infrastructure and the tests names it but the one that declares it, so nothing misses its adapter at run time; a context wired by hand creates the repository of an aggregate with the first command that needs it, since a constant nothing reads is refused by the lint.',
    bad: `// infrastructure/external/stripe-payment-gateway.ts, imported by no module file and by no file of the platform
export class StripePaymentGateway implements PaymentGateway {}`,
    good: `// declared style: infrastructure/external/stripe-payment.gateway.ts
@Gateway(PaymentGateway)
export class StripePaymentGateway implements PaymentGateway {}
// explicit style: billing.module.ts
builder.bind(PaymentGateway).toClass(StripePaymentGateway, [PaymentsSettings]);
// kept on purpose
// ddd-ts-kit-disable-next-line declarations/port-adapter-wired -- ADR-0007: kept until the switch back is decided
export class StripePaymentGateway implements PaymentGateway {}`,
  },
  scope: 'project',
  judge(project) {
    const composed = composedClasses(project);
    const needed = neededPorts(project);
    const roots = project.files.filter((file) => isCompositionRoot(file, project));

    return perFile(project, this.id, (file) => {
      const place = inLayer(file, 'infrastructure');

      if (place === undefined || isLeftToDo(file)) {
        return [];
      }

      return implementations(file)
        .filter(
          ({ shape, port }) =>
            needed(port) && !composed.has(`${file.path}#${shape.name}`) && !isDeclared(file, project, shape),
        )
        .map((implementation) =>
          unwired({ ...implementation, subjects: rootsOf(roots, place.context) }, project, place.context),
        );
    });
  },
};

/**
 * An adapter the generator wrote is wired once the outside system is ready, a step its markers
 * name: until they are done, the file is listed by `ddd-ts-kit todo`, not reported here.
 */
function isLeftToDo({ scan }: SourceFile): boolean {
  return scan.comments.some(({ text }) => LEFT_TO_DO.test(text));
}

/**
 * Whether some class needs a port: a file outside the infrastructure and the tests names it, other
 * than the one that declares it (a handler, a policy, a service, a module). A port nobody needs
 * yet is not missing at run time, and a hand-wired context creates its adapter with its first
 * user: until then the adapter is not judged.
 */
function neededPorts(project: Project): (port: string) => boolean {
  const readers = project.files.filter(
    (file) => !file.isTest && !(file.location.area === 'context' && file.location.layer === 'infrastructure'),
  );

  const known = new Map<string, boolean>();

  return (port) => {
    const named = new RegExp(String.raw`\b${escapeRegExp(port)}\b`);
    const declared = new RegExp(String.raw`\bclass\s+${escapeRegExp(port)}\b`);
    const answer = known.get(port) ?? readers.some(({ scan }) => named.test(scan.code) && !declared.test(scan.code));

    known.set(port, answer);

    return answer;
  };
}

/** `<file>#<class>` for each class a file of the composition root imports as a value. */
function composedClasses(project: Project): ReadonlySet<string> {
  const composing = project.files.filter((file) => isCompositionRoot(file, project));

  return new Set(
    composing.flatMap(({ imports }) =>
      imports.flatMap(({ target, names, typeNames }) =>
        target.kind === 'file'
          ? names.filter((name) => !typeNames.includes(name)).map((name) => `${target.path}#${name}`)
          : [],
      ),
    ),
  );
}

function isCompositionRoot({ isTest, location, path }: SourceFile, project: Project): boolean {
  if (isTest) {
    return false;
  }

  if (location.area === 'main' || location.area === 'platform') {
    return true;
  }

  return (
    (location.area === 'context' && location.layer === 'module') ||
    new RegExp(`^${project.config.sourceRoot}/apps/[^/]+/main\\.ts$`).test(path)
  );
}

/** The concrete classes of the module that implement a class imported from a port file, each with its first port. */
function implementations(file: SourceFile): Implementation[] {
  return file.structure.classes.flatMap((shape) => {
    const ports = shape.depth === 0 && !shape.isAbstract ? shape.implemented.flatMap((name) => portOf(file, name)) : [];
    const [port] = ports;

    return port === undefined ? [] : [{ shape, ...port }];
  });
}

function portOf(file: SourceFile, name: string): { port: string; repository: boolean }[] {
  const target = importedFrom(file, name)?.target;

  if (target?.kind !== 'file' || !isPortFile(target.path, target.location)) {
    return [];
  }

  return [{ port: name, repository: target.location.area === 'context' && target.location.layer === 'domain' }];
}

/**
 * In the declared style a class is wired by its decorator. The exported class of a role file is
 * judged by `declarations/role-declared`, which already reports it when it declares nothing.
 */
function isDeclared(file: SourceFile, project: Project, shape: ClassShape): boolean {
  if (!isDeclaredStyle(project)) {
    return false;
  }

  const declared = classesOf(file.scan).find((candidate) => candidate.name === shape.name);

  if (declared?.decorations.some(({ name }) => ADAPTER_DECORATORS.includes(name)) === true) {
    return true;
  }

  return shape.isExported && declaredRoleOf(pathInContext(project, file) ?? '', WITHOUT_MODULE) !== undefined;
}

function unwired(
  { shape, port, repository, subjects }: Implementation & { readonly subjects: readonly string[] },
  project: Project,
  context: string,
): Finding {
  const marker = `if it is kept unwired on purpose, write docs/adr/NNNN-<slug>.md and put \`// ddd-ts-kit-disable-next-line ${RULE_ID} -- ADR-NNNN: <why>\` above the class`;

  if (isDeclaredStyle(project)) {
    const decorator = repository ? `@Repository(${port})` : `@Gateway(${port}) or @Adapter(${port}, { kind })`;
    const files = repository ? 'infrastructure/persistence/*.repository.ts' : '*.gateway.ts or *.adapter.ts';

    return {
      line: shape.line,
      message: `${shape.name} implements the port ${port}, but carries no declaration and no file of the composition root imports it: nothing binds it, and the port is missing at run time.`,
      fix: `Put ${decorator} from ${DECLARATIONS_ENTRY} above the class, in a role file (${files}), or bind it in the platform; ${marker}.`,
      subjects,
    };
  }

  return {
    line: shape.line,
    message: `${shape.name} implements the port ${port}, but no file of the composition root imports it: nothing binds it, and the port is missing at run time.`,
    fix: `Bind it in ${context}.module.ts, \`builder.bind(${port}).toClass(${shape.name}, [..])\`, or in src/main.ts; ${marker}.`,
    subjects,
  };
}

/**
 * The files the wiring of the adapter is written in: the module files of its own context, and the
 * files of the composition root outside the contexts that import a file of that context. Any other
 * file of the platform binds nothing of the context, and a check asked about it says nothing of this.
 */
function rootsOf(roots: readonly SourceFile[], context: string): string[] {
  const isOfContext = (location: SourceFile['location']): boolean =>
    location.area === 'context' && location.context === context;

  return roots
    .filter(
      ({ location, imports }) =>
        isOfContext(location) ||
        (location.area !== 'context' &&
          imports.some(({ target }) => target.kind === 'file' && isOfContext(target.location))),
    )
    .map(({ path }) => path);
}
