import { updateRobotOf, type Config } from '../config';
import { stackVars } from '../stack/stack-vars';
import { WITH_DATABASE } from '../stack/with-database';
import { AGENT_INSTRUCTION } from '../sdk/agent-instruction';
import type { RenderContext } from '../templating';
import { knipVars } from './knip-vars';

/** The Keycloak release the compose service runs and the realm file was written and imported for. */
const KEYCLOAK_VERSION = '26.8.0';

/** What the templates of `init` read: the variables of the stack, then the ones only a new project needs. */
export function templateVars(config: Config, projectName: string): RenderContext {
  const { database, docsUi, ci, cache, broker, errors, storage, search } = config.stack;

  return {
    ...stackVars(config),
    project: { name: projectName },
    docs: { any: docsUi !== 'none', ui: docsUi },
    knip: knipVars(config),
    ci: { github: ci === 'github' || ci === 'both', gitlab: ci === 'gitlab' || ci === 'both', any: ci !== 'none' },
    extras: extrasVars(config.ci.extras),
    updates: updatesVars(config),
    needs: { url: readsUrl(config), text: readsText(config) },
    keycloak: { version: KEYCLOAK_VERSION },
    sdk: { on: config.sdk !== undefined, instruction: AGENT_INSTRUCTION },
    compose: {
      volumes:
        database === 'postgres' ||
        database === 'mysql' ||
        cache === 'redis' ||
        ['redis', 'nats'].includes(broker) ||
        errors === 'sentry' ||
        storage === 's3' ||
        search === 'opensearch',
    },
    database: {
      postgres: database === 'postgres',
      mysql: database === 'mysql',
      sqlite: database === 'sqlite',
      server: database === 'postgres' || database === 'mysql',
    },
  };
}

/** The robot that updates the dependencies of a project with a pipeline, by its name. */
function updatesVars(config: Config): RenderContext {
  const robot = config.stack.ci === 'none' ? undefined : updateRobotOf(config.stack.ci, config.ci.updates);

  return { dependabot: robot === 'dependabot', renovate: robot === 'renovate' };
}

/** The extra jobs of the pipeline, by the name a template asks for. */
function extrasVars(extras: readonly string[]): RenderContext {
  const gitlab = ['gitlab-sast', 'gitlab-secret-detection', 'gitlab-dependency-scanning'];

  return {
    codeql: extras.includes('codeql'),
    dependencyReview: extras.includes('dependency-review'),
    gitlabSast: extras.includes('gitlab-sast'),
    gitlabSecretDetection: extras.includes('gitlab-secret-detection'),
    gitlabDependencyScanning: extras.includes('gitlab-dependency-scanning'),
    gitlabSecurity: extras.some((extra) => gitlab.includes(extra)),
    claudeReview: extras.includes('claude-review'),
    claudeTriage: extras.includes('claude-triage'),
    claude: extras.includes('claude-review') || extras.includes('claude-triage'),
    gitlabInclude: extras.some((extra) => gitlab.includes(extra) || extra.startsWith('claude-')),
    none: extras.length === 0,
  };
}

/** Whether the validated configuration holds at least one URL: the reader of URLs is written only then. */
function readsUrl(config: Config): boolean {
  const { orm, broker, cache, httpCache, search } = config.stack;

  return (
    httpCache === 'varnish' ||
    WITH_DATABASE.includes(orm) ||
    verifiesTokens(config) ||
    ['rabbitmq', 'nats', 'redis'].includes(broker) ||
    cache === 'redis' ||
    search === 'opensearch'
  );
}

/** Whether the validated configuration holds a required text that is not a URL: the names a token is checked against, a list of brokers. */
function readsText(config: Config): boolean {
  return verifiesTokens(config) || config.stack.broker === 'kafka' || config.stack.httpCache === 'varnish';
}

function verifiesTokens(config: Config): boolean {
  const { authn, http } = config.stack;

  return (authn === 'jwt' || authn === 'keycloak' || authn === 'passport') && http !== 'none';
}
