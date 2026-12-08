import { beforeAll, describe, expect, it } from 'vitest';
import { cli, read, write } from './helpers';
import { initProject } from './support/init-project';
import { jsonAt } from './support/json-at';

const CONFIG = 'ddd-ts-kit.config.json';

const BILLING_EVENTS = [
  ['Issued', 'Sent to the customer'],
  ['Paid', 'Settled in full'],
  ['Cancelled', 'Withdrawn before payment'],
  ['Reminded', 'Recalled to the customer'],
  ['Refunded', 'Paid back to the customer'],
] as const;

const HEADER = `# Slices

| # | Context | Kind | Slice | Start with | Depends on | Owner | Status |
|---|---|---|---|---|---|---|---|
`;

const row = (id: number, context: string): string =>
  `| M1.${String(id).padStart(2, '0')} | ${context} | slice | Slice ${id} | | | ${context} | todo |\n`;

/** Declares `upstream` as a supplier of `context`, as the owner of the context map would. */
function declareUpstream(root: string, context: string, upstream: string): void {
  write(
    root,
    CONFIG,
    read(root, CONFIG).replace(
      new RegExp(String.raw`("${context}": \{\s*"classification": "[a-z]+",\s*"upstreams": )\[\]`),
      `$1[{ "context": "${upstream}", "relationship": "published-language" }]`,
    ),
  );
}

function step(root: string, ...args: string[]): void {
  const result = cli(root, ...args);

  if (result.code !== 0) {
    throw new Error(`${args.join(' ')} failed: ${result.stderr || result.stdout}`);
  }
}

/** `shipping` reacts to one more event of the invoices of billing. */
function consumeFromBilling(root: string, [event, meaning]: readonly [string, string]): void {
  step(root, 'generate', 'integration-event', 'billing', 'Invoice', event, '--term', `${event}=${meaning}`);
  step(root, 'generate', 'integration-handler', 'shipping', 'billing', `billing.invoice.${event.toLowerCase()}`);
}

describe('status --boundaries', () => {
  let root: string;

  beforeAll(() => {
    root = initProject('--context', 'billing:core', '--context', 'shipping:supporting', '--context', 'mailing:generic');
    declareUpstream(root, 'shipping', 'billing');
    step(root, 'generate', 'aggregate', 'billing', 'Invoice', '--term', 'Invoice=A request for payment');
    step(root, 'generate', 'aggregate', 'shipping', 'Parcel', '--term', 'Parcel=What a carrier takes');
    BILLING_EVENTS.slice(0, 4).forEach((event) => consumeFromBilling(root, event));
  });

  it('says none while nothing suggests a second look, and status says nothing of the boundaries', () => {
    const boundaries = cli(root, 'status', '--boundaries');

    expect(boundaries.code).toBe(0);
    expect(boundaries.stdout).toBe('Boundary signals: none');
    expect(cli(root, 'status', '--boundaries', '--json').json()).toEqual({ signals: [] });
    expect(cli(root, 'status').stdout).not.toContain('Boundary signals');
    expect(jsonAt(cli(root, 'status', '--json').json(), 'boundarySignals')).toBeUndefined();
  });

  it('names a context that consumes five event types of another, and status counts the signal in one line', () => {
    consumeFromBilling(root, BILLING_EVENTS[4]);
    // A second version of an event is the same event.
    step(root, 'generate', 'integration-event', 'billing', 'Invoice', 'Issued', '--version', '2');

    const boundaries = cli(root, 'status', '--boundaries');

    expect(boundaries.code).toBe(0);

    expect(boundaries.stdout).toBe(
      [
        'Boundary signals: 1, each a reason to look at a boundary again with its owner, never a failure',
        '  billing -> shipping: shipping consumes 5 integration events of billing (5 or more) (skill ddd-ts-kit:bounded-contexts)',
      ].join('\n'),
    );

    const status = cli(root, 'status');

    expect(status.code).toBe(0);
    expect(status.stdout.endsWith('\n\nBoundary signals: 1 (ddd-ts-kit status --boundaries lists them)')).toBe(true);
    expect(jsonAt(cli(root, 'status', '--json').json(), 'boundarySignals')).toBe(1);
    expect(cli(root, 'status', '--ready').stdout).toContain('Boundary signals: 1 (');
  });

  it('names two contexts that consume events of each other', () => {
    declareUpstream(root, 'billing', 'shipping');

    step(
      root,
      'generate',
      'integration-event',
      'shipping',
      'Parcel',
      'Shipped',
      '--term',
      'Shipped=Left with a carrier',
    );

    step(root, 'generate', 'integration-handler', 'billing', 'shipping', 'shipping.parcel.shipped');

    expect(jsonAt(cli(root, 'status', '--boundaries', '--json').json(), 'signals')).toContainEqual({
      kind: 'event-cycle',
      subject: 'billing, shipping',
      contexts: ['billing', 'shipping'],
      fact: 'integration events consumed in a cycle (billing 1 of shipping, shipping 5 of billing)',
      skill: 'context-map',
    });
  });

  it('leaves out an event whose first word is no context of the project', () => {
    write(
      root,
      'src/contexts/mailing/application/integration/handlers/carrier-parcel-lost.integration-handler.ts',
      "export class CarrierParcelLostIntegrationHandler {\n  static readonly eventType = 'carrier.parcel.lost';\n}\n",
    );

    const signals = jsonAt(cli(root, 'status', '--boundaries', '--json').json(), 'signals');

    expect(JSON.stringify(signals)).not.toContain('carrier');
    expect(JSON.stringify(signals)).not.toContain('mailing');
  });

  it('names a shared kernel that holds ten source files and more than the smallest context, specs and tests aside', () => {
    for (let index = 1; index <= 10; index += 1) {
      write(root, `src/shared-kernel/domain/concept-${index}.vo.ts`, `export class Concept${index} {}\n`);
    }

    write(root, 'src/shared-kernel/domain/concept-1.vo.spec.ts', 'export {};\n');
    write(root, 'src/shared-kernel/test/builders/concept.builder.ts', 'export {};\n');
    write(root, 'src/shared-kernel/README.md', '# Shared kernel\n');

    expect(cli(root, 'status', '--boundaries').stdout).toContain(
      '\n  src/shared-kernel: 10 source files, more than the smallest context (mailing, 3) (skill ddd-ts-kit:bounded-contexts)',
    );
  });

  it('names a context whose rows of the plan, the archived ones counted, are far more than those of the others', () => {
    const open = [1, 2, 3, 4, 5, 6].map((id) => row(id, 'billing')).join('');
    const others = `${row(20, 'shipping')}${row(21, 'shipping')}${row(22, 'mailing')}${row(23, 'conductor')}`;
    const archived = [7, 8, 9, 10].map((id) => row(id, 'billing').replace('todo', 'done')).join('');

    write(root, 'docs/architecture/slices.md', `${HEADER}${open}${others}`);
    write(root, 'docs/architecture/slices/archive/M0.md', `${HEADER.replace('Slices', 'M0')}${archived}`);

    expect(cli(root, 'status', '--boundaries').stdout).toContain(
      '\n  billing: 10 rows of the plan, the median of the other contexts is 1.5 (skill ddd-ts-kit:bounded-contexts)',
    );

    expect(jsonAt(cli(root, 'status', '--json').json(), 'boundarySignals')).toBe(4);
  });
});
