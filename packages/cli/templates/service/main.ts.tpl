// Imported first on purpose: instrumentation has to be installed before any module it patches is loaded.
import { tracing } from '{{alias.platform}}/observability/tracing{{alias.ext}}';
{{#if errors.sentry}}
// Imported second on purpose: a failure while the rest of the application loads is already reported.
import { errors } from '{{alias.platform}}/observability/errors{{alias.ext}}';
{{/if}}
{{#if httpCache.varnish}}
import { VarnishCachePurger } from '@ddd-ts-kit/http/purgers';
import { PurgingPublisher } from '@ddd-ts-kit/kernel/infrastructure';
{{/if}}
{{#if http.any}}
import { createAuthenticator } from '{{alias.platform}}/auth/authentication/create-authenticator{{alias.ext}}';
{{/if}}
import { composeApplication } from '{{alias.platform}}/composition/compose-application{{alias.ext}}';
import { loadConfig } from '{{alias.platform}}/config/load-config{{alias.ext}}';
import { openPersistence } from '{{alias.platform}}/database/open-persistence{{alias.ext}}';
import { {{events.providerName}} } from '{{alias.platform}}/events/{{events.providerFile}}{{alias.ext}}';
{{#if events.outbox}}
import { startOutboxRelay } from '{{alias.platform}}/events/start-outbox-relay{{alias.ext}}';
{{/if}}
{{#if files.any}}
import { openFiles } from '{{alias.platform}}/files/open-files{{alias.ext}}';
{{/if}}
{{#if http.any}}
import { startHttpServer } from '{{alias.platform}}/http/start-http-server{{alias.ext}}';
{{/if}}
import { jobSettings } from '{{alias.platform}}/jobs/job-settings{{alias.ext}}';
{{#if cache.redis}}
import { openRedis } from '{{alias.platform}}/redis/open-redis{{alias.ext}}';
{{/if}}
{{service.imports}}
// The context "{{context.kebab}}" alone, on the kernel and the platform: the same code as in the whole application, another composition root.
const config = loadConfig(process.env);
{{#if persistence.needsUrl}}
const persistence = {{persistence.await}}openPersistence(config);
{{/if}}
{{#unless persistence.needsUrl}}
const persistence = openPersistence();
{{/unless}}
{{#if cache.redis}}
const redis = openRedis(config);
{{/if}}

const application = composeApplication(
  persistence,
  {
    events: {{events.provider}},
    {{#if errors.sentry}}
    errors,
    {{/if}}
    {{#if http.any}}
    authenticator: createAuthenticator(config),
    {{/if}}
    log: { ...config.log, service: config.serviceName, environment: config.environment },
    traceConsumers: config.tracing.consumers,
    resilience: config.resilience,
    // A context run alone takes its jobs with it, and only its own: the jobs of the platform stay with the whole application.
    jobs: { start: config.runJobs, settings: jobSettings(process.env, '{{context.kebab}}') },
    platformJobs: false,
    {{#if tenancy.any}}
    tenants: config.tenants,
    {{/if}}
    {{#if cache.redis}}
    redis,
    {{/if}}
    {{#if files.any}}
    files: openFiles(config.files),
    {{/if}}
    {{#if search.opensearch}}
    search: config.search,
    {{/if}}
  },
  {{service.selection}}
);

await application.start();

{{#if events.outbox}}
const relay = startOutboxRelay({
  store: persistence.outbox,
  {{#if httpCache.varnish}}
  // The purge requests the use cases of the context wrote with their commands go to Varnish, every other event to the provider.
  publisher: new PurgingPublisher(
    new VarnishCachePurger({ url: config.varnishUrl, key: config.varnishPurgeKey }),
    application.eventBus,
  ),
  {{/if}}
  {{#unless httpCache.varnish}}
  publisher: application.eventBus,
  {{/unless}}
  intervalMs: config.outboxRelayIntervalMs,
  logger: application.logger,
  metrics: application.metrics,
  {{#if errors.sentry}}
  errors,
  {{/if}}
  {{#if cache.relaySignal}}
  wakeOn: redis.relaySignal,
  {{/if}}
  {{#if persistence.signals}}
  wakeOn: persistence.relaySignal,
  {{/if}}
});

{{/if}}
{{#if http.any}}
const server = await startHttpServer(application, config);

application.logger.info('listening', { context: '{{context.kebab}}', port: server.port });
{{/if}}
{{#unless http.any}}
application.logger.info('started', { context: '{{context.kebab}}' });
{{/unless}}

process.once('SIGTERM', () => void shutdown());
process.once('SIGINT', () => void shutdown());

async function shutdown(): Promise<void> {
  {{#if http.any}}
  await server.close();
  {{/if}}
  {{#if events.outbox}}
  await relay.stop();
  {{/if}}
  await application.stop();
  {{#if cache.redis}}
  await redis.close();
  {{/if}}
  await persistence.close();
  await tracing.shutdown();
}
