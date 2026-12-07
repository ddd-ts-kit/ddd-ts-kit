import { describe, expect, it } from '{{tests.module}}';
import { givenProcess } from '@ddd-ts-kit/testing';
import { {{name.pascal}}Process } from '{{alias.context}}/application/processes/{{name.kebab}}.process{{alias.ext}}';

const deadline = new Date('2026-03-01T12:00:00.000Z');
const {{name.camel}} = new {{name.pascal}}Process();
const waiting = { id: '{{name.kebab}}-1', deadline: deadline.toISOString() };

describe('{{name.title}}', () => {
  it('starts and waits until its deadline', () => {
    givenProcess<typeof waiting>(undefined)
      .when((current) => {{name.camel}}.started('{{name.kebab}}-1', deadline, current))
      .thenState(waiting)
      .thenTimeouts([{ name: 'deadline', at: deadline }])
      .thenCommands([]);
  });

  it('does not start twice', () => {
    givenProcess(waiting)
      .when((current) => {{name.camel}}.started('{{name.kebab}}-1', deadline, current))
      .thenIgnored();
  });

  it('ends in time and disarms its deadline', () => {
    givenProcess(waiting)
      .when((current) => {{name.camel}}.completed(current))
      .thenCancelled(['deadline'])
      .thenEnded();
  });

  it('ends at its deadline', () => {
    givenProcess(waiting).when(timedOut('deadline')).thenEnded();
  });

  it('recognises the state it saved', () => {
    expect({{name.pascal}}Process.isState(waiting)).toBe(true);
    expect({{name.pascal}}Process.isState({ id: 'unknown-1' })).toBe(false);
  });

  // TODO(domain): one case per step, and the commands a missed deadline sends.
  it.todo('sends the command that answers a missed deadline');
  it.todo('does not wait for its deadline when its end arrives before its start');
});

function timedOut(timeout: string) {
  return (current: typeof waiting | undefined) =>
    current === undefined ? undefined : {{name.camel}}.timedOut(timeout, current);
}
