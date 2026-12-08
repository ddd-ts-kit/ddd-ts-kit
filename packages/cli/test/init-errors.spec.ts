import { describe, expect, it } from 'vitest';
import { cli, exists, read, walk } from './helpers';
import { initFailure } from './support/init-failure';
import { initProject } from './support/init-project';
import { jsonAt } from './support/json-at';
import { readJson } from './support/read-json';
import { textsAt } from './support/texts-at';
import { KIT_RANGE } from './support/kit-range';

const SENTRY = ['--errors', 'sentry'];

const TRACE_OF_REPORTING =
  /@ddd-ts-kit\/sentry|@sentry\/node|SENTRY_|glitchtip|platform\/errors|ErrorReporter|DeadLetterReports/i;

const platform = (root: string, file: string): string => read(root, `src/platform/${file}`);
const reported = (...flags: readonly string[]): string => initProject(...SENTRY, ...flags);

describe('init --errors', () => {
  it('records the choice, none unless asked', () => {
    expect(jsonAt(readJson(initProject(), 'ddd-ts-kit.config.json'), 'stack', 'errors')).toBe('none');
    expect(jsonAt(readJson(reported(), 'ddd-ts-kit.config.json'), 'stack', 'errors')).toBe('sentry');
    expect(cli(initProject(), 'init', '--help').stdout).toContain('[--errors none|sentry]');
  });

  it('refuses a reporter it does not know, and names the ones it does', () => {
    const refused = initFailure('--errors', 'bugsnag');

    expect(refused.code).toBe(2);
    expect(refused.message).toBe('Unknown value "bugsnag" for --errors.');
    expect(refused.fix).toBe('Use one of: none, sentry.');
  });

  it.each([
    [['--di', 'manual', '--http', 'fastify']],
    [['--http', 'nest', '--orm', 'knex', '--broker', 'rabbitmq', '--cache', 'redis']],
    [['--http', 'none', '--orm', 'none']],
    [['--http', 'none', '--di', 'manual', '--orm', 'none']],
    [['--style', 'explicit', '--broker', 'nats', '--audit', 'off']],
    [['--orm', 'prisma', '--assembly', 'discovery', '--broker', 'kafka', '--authn', 'keycloak']],
    [['--orm', 'custom', '--tests', 'jest', '--broker', 'custom', '--authz', 'custom', '--authn', 'none']],
    [['--orm', 'typeorm', '--di', 'manual', '--broker', 'redis', '--authz', 'rebac']],
  ])('goes with every other choice of the stack (%j)', (flags) => {
    const root = reported(...flags);

    expect(read(root, 'src/main.ts')).toContain("import { errors } from '@/platform/observability/errors';");
    expect(platform(root, 'observability/errors.ts')).toContain('initSentry(');

    expect(platform(root, 'config/load-config.ts')).toContain('errorReporting: readErrorReporting(env, environment),');
  });

  it('changes nothing of a project that reports nowhere', () => {
    const root = initProject('--broker', 'rabbitmq', '--cache', 'redis', '--context', 'billing:core');

    cli(root, 'generate', 'service', 'billing');
    cli(root, 'generate', 'worker');

    // The staging of files is handed the ErrorReporter port, the no-op one of the kernel module here: it reports nothing.
    const files = walk(root).filter(
      (file) => file !== 'ddd-ts-kit.config.json' && !file.startsWith('src/platform/files/'),
    );

    expect(files.filter((file) => TRACE_OF_REPORTING.test(read(root, file)))).toEqual([]);
    expect(exists(root, 'src/platform/observability/errors.ts')).toBe(false);
  });
});

describe('the composition root of a project that reports to Sentry or GlitchTip', () => {
  it('starts the reporter second, from the validated configuration, and reports what nothing caught', () => {
    const root = reported();
    const [first, , second] = read(root, 'src/main.ts').split('\n').slice(1);

    expect(first).toBe("import { tracing } from '@/platform/observability/tracing';");
    expect(second).toBe("import { errors } from '@/platform/observability/errors';");

    expect(platform(root, 'observability/errors.ts')).toContain(
      "import { reportProcessFailures } from '@ddd-ts-kit/kernel/infrastructure';\nimport { initSentry } from '@ddd-ts-kit/sentry';",
    );

    expect(platform(root, 'observability/errors.ts')).toContain(
      'export const errors = initSentry(loadConfig(process.env).errorReporting);',
    );

    expect(platform(root, 'observability/errors.ts')).toContain('\nreportProcessFailures(errors);\n');
    expect(platform(root, 'observability/errors.ts')).not.toContain("process.env['SENTRY");
  });

  it('binds the port of the kernel to the reporter on tsyringe: buses, jobs, HTTP, and the flush of container.stop()', () => {
    const root = reported();

    const use =
      '.use((message, next, info) =>\n      errorReportingMiddleware(resolve(ErrorReporter), foundations.scope)(message, next, info),\n    )';

    expect(read(root, 'src/main.ts')).toContain(
      'const application = composeApplication(\n  persistence,\n  {\n    events: inProcessEvents(),\n    errors,\n',
    );

    const composition = platform(root, 'composition/compose-application.ts');

    expect(composition).toContain('    ...(options.errors === undefined ? {} : { errorReporter: options.errors }),\n');
    expect(composition).toContain('      errors: container.resolve(ErrorReporter),\n');

    expect(platform(root, 'composition/platform.module.ts')).toContain('  readonly errors?: ErrorReporter;\n');

    expect(platform(root, 'buses/create-command-bus.ts')).toContain(
      `return new InMemoryCommandBus()\n    ${use}\n    .use(loggingMiddleware(`,
    );

    expect(platform(root, 'buses/create-query-bus.ts')).toContain(
      `return new InMemoryQueryBus()\n    ${use}\n    .use(loggingMiddleware(`,
    );

    const boundary = platform(root, 'auth/authentication/http-boundary.ts');

    expect(boundary).toContain('  const report = reportHttpErrors(errors);\n');

    expect(boundary).toContain('errorCode: context.problem.code,\n      });\n\n      report(error, context);\n    },');
  });

  it.each([[['--di', 'manual']], [['--http', 'nest']]])(
    'wires it by hand the same way, and flushes it when the application stops (%j)',
    (flags) => {
      const root = reported(...flags);
      const foundations = platform(root, 'composition/lay-foundations.ts');
      const compose = platform(root, 'composition/compose-application.ts');

      expect(foundations).toContain('const errors = traced.errorReporter(options.errors ?? new NoopErrorReporter());');
      expect(foundations).toContain('{ ...parts, onRun: reportFailedRuns(errors) }');

      expect(platform(root, 'buses/create-command-bus.ts')).toContain(
        '    .use(errorReportingMiddleware(foundations.errors, foundations.scope))\n    .use(loggingMiddleware(foundations.logger))',
      );

      expect(platform(root, 'composition/platform.ts')).toContain('  readonly errors: ErrorReporter;\n');

      expect(compose).toContain(
        'clock: platform.clock,\n    logger: platform.logger,\n    refusals: platform.audit.refusals,\n    errors: platform.errors,\n    presentation,\n  });',
      );

      expect(compose).toContain('    stop: () => stop(platform, options),\n');

      expect(compose).toContain(
        '  await platform.jobs.stop();\n  await platform.backgroundJobs.stop();\n  await options.events.close();\n  await platform.errors.flush(2_000);\n  await platform.logger.flush();\n}',
      );
    },
  );

  it('reports without an HTTP boundary too: the buses, the jobs and the process remain', () => {
    const root = reported('--http', 'none');

    expect(exists(root, 'src/platform/auth/authentication/http-boundary.ts')).toBe(false);
    expect(platform(root, 'composition/compose-application.ts')).toContain('{ errorReporter: options.errors }');
    expect(platform(root, 'composition/compose-application.ts')).not.toContain('  ErrorReporter,\n');

    expect(platform(root, 'buses/create-command-bus.ts')).toContain(
      'errorReportingMiddleware(resolve(ErrorReporter), foundations.scope)',
    );
  });

  it.each(['rabbitmq', 'kafka', 'nats', 'redis'])(
    'reports the events %s gives up, with what their handler threw',
    (broker) => {
      const root = reported('--broker', broker);
      const provider = platform(root, 'events/create-event-provider.ts');

      expect(read(root, 'src/main.ts')).toContain('    events: createEventProvider(config, errors),\n');

      expect(provider).toContain(
        'export function createEventProvider(config: AppConfig, errors: ErrorReporter = new NoopErrorReporter()): EventProvider {',
      );

      expect(provider).toContain('  const deadLetters = new DeadLetterReports(errors);\n\n  const bus = new ');
      expect(provider).toContain('...failure }));\n      deadLetters.onFailure(failure);\n    },');
      expect(provider).toContain('    forConsumer: (name) => deadLetters.observing(bus.forConsumer(name)),\n');
      expect(read(root, 'test/e2e/support/start-application.ts')).toContain('createEventProvider(config);');
    },
  );

  it('reports an event the outbox relay declares dead, and leaves a broker of your own to you', () => {
    const root = reported('--broker', 'custom');
    const relay = platform(root, 'events/start-outbox-relay.ts');

    expect(relay).toContain('  readonly errors?: ErrorReporter;\n');

    expect(relay).toContain(
      '  const deadLetters = new DeadLetterReports(options.errors ?? new NoopErrorReporter());\n\n  const relay = new OutboxRelay({',
    );

    expect(relay).toContain(
      "    onFailure: (failure) => {\n      options.logger.error('outbox relay failure', { ...failure });\n      deadLetters.onFailure(failure);\n    },",
    );

    expect(read(root, 'src/main.ts')).toContain(
      '  logger: application.logger,\n  metrics: application.metrics,\n  errors,\n});',
    );

    expect(read(root, 'src/main.ts')).toContain('    events: createEventProvider(),\n    errors,\n');
    expect(platform(root, 'events/create-event-provider.ts')).not.toContain('DeadLetterReports');
    expect(exists(reported('--orm', 'none'), 'src/platform/events/start-outbox-relay.ts')).toBe(false);
  });
});

describe('the configuration of error reporting', () => {
  it('validates the three variables with the rest, and stays inactive without a DSN', () => {
    const root = reported();
    const loader = platform(root, 'config/load-config.ts');

    expect(platform(root, 'config/app-config.ts')).toContain('  readonly errorReporting: ErrorReportingConfig;\n');

    expect(platform(root, 'config/app-config.ts')).toContain(
      'interface ErrorReportingConfig {\n  readonly dsn?: string;\n  readonly environment: string;\n  readonly release?: string;\n',
    );

    expect(loader).toContain(
      "  const dsn = env.optionalUrl('SENTRY_DSN', 'to report nothing');\n  const release = env.optional('SENTRY_RELEASE');",
    );

    expect(loader).toContain(
      "    ...(dsn === undefined ? {} : { dsn }),\n    environment: env.optional('SENTRY_ENVIRONMENT') ?? environment,\n    ...(release === undefined ? {} : { release }),",
    );

    expect(loader).toContain("scrubMessages: env.flag('SENTRY_SCRUB_MESSAGES', false),");
  });

  it('documents them in .env.example, commented out: a copied file reports nothing', () => {
    const env = read(reported(), '.env.example');

    expect(env).toContain('# SENTRY_DSN=http://<public-key>@localhost:8000/1\n');

    expect(env).toContain(
      '# SENTRY_ENVIRONMENT=development\n# SENTRY_RELEASE=\n# true removes the message of every reported error that is not a DomainError: for a tracker hosted by a third party.\n# SENTRY_SCRUB_MESSAGES=false\nGLITCHTIP_PORT=8000\n',
    );

    expect(env.split('\n').filter((line) => line.startsWith('SENTRY_'))).toEqual([]);
  });

  it('adds the adapter and the SDK it is written against to the manifest', () => {
    const dependencies = textsAt(readJson(reported(), 'package.json'), 'dependencies');

    expect(dependencies).toMatchObject({
      '@ddd-ts-kit/sentry': KIT_RANGE,
      '@sentry/node': '^11.6.0',
      '@opentelemetry/api': '^1.10.0',
    });

    expect(textsAt(readJson(reported('--di', 'manual'), 'package.json'), 'dependencies')).toMatchObject({
      '@ddd-ts-kit/sentry': KIT_RANGE,
      '@ddd-ts-kit/scheduling': KIT_RANGE,
    });
  });
});

describe('the other entry points of a project that reports', () => {
  it('gives the worker the same reporter, second import, and nothing else to flush', () => {
    const root = reported('--broker', 'nats');

    expect(cli(root, 'generate', 'worker').code).toBe(0);

    const worker = read(root, 'src/apps/worker/main.ts');

    expect(worker.split('\n').slice(1, 4)).toEqual([
      "import { tracing } from '@/platform/observability/tracing';",
      '// Imported second on purpose: a failure while the rest of the application loads is already reported.',
      "import { errors } from '@/platform/observability/errors';",
    ]);

    expect(worker).toContain('    events: createEventProvider(config, errors),\n    errors,\n');
    expect(worker).toContain('  await application.stop();\n  await persistence.close();\n  await tracing.shutdown();');
  });

  it.each([[[]], [['--di', 'manual']]])(
    'gives a context run alone the same reporter, for its use cases and its relay (%j)',
    (flags) => {
      const root = reported(...flags, '--context', 'billing:core');

      expect(cli(root, 'generate', 'service', 'billing').code).toBe(0);

      const service = read(root, 'src/apps/billing/main.ts');

      expect(service.split('\n')[3]).toBe("import { errors } from '@/platform/observability/errors';");
      expect(service).toContain('    events: inProcessEvents(),\n    errors,\n');
      expect(service).toContain('  logger: application.logger,\n  metrics: application.metrics,\n  errors,\n});');
    },
  );

  it('writes them without a reporter in a project that has none', () => {
    const root = initProject('--context', 'billing:core');

    cli(root, 'generate', 'worker');
    cli(root, 'generate', 'service', 'billing');

    expect(read(root, 'src/apps/worker/main.ts')).not.toContain('errors');
    expect(read(root, 'src/apps/billing/main.ts')).not.toContain('errors');
  });
});
