import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as application from '../src/application';
import * as declarations from '../src/declarations';
import * as domain from '../src/domain';
import * as eventSourcing from '../src/event-sourcing';
import * as files from '../src/files';
import * as root from '../src/index';
import * as infrastructure from '../src/infrastructure';
import * as readModel from '../src/read-model';
import * as testing from '../src/testing';

const SOURCES = fileURLToPath(new URL('../src', import.meta.url));
const SPECIFIER = /^(?:import|export)\s(?:[^;]*?\sfrom\s+)?'([^']+)';/gm;

/**
 * The domain, which the root exports alone, then each entry of a layer or a topic: a name lives in
 * one of them. The declarations entry stands apart: its `Repository` is a decorator beside the
 * port of the domain, and it hands the types a declaration is written with.
 */
const ENTRIES: Readonly<Record<string, object>> = {
  domain,
  application,
  'event-sourcing': eventSourcing,
  files,
  infrastructure,
  'read-model': readModel,
  testing,
};

function sourceOf(entry: string): string {
  return path.join(SOURCES, `${entry}.ts`);
}

/** What `file` imports or exports from, type-only statements included: files of the kernel resolved, anything else as written. */
function importedBy(file: string): string[] {
  return [...readFileSync(file, 'utf8').matchAll(SPECIFIER)].map(([, specifier = '']) =>
    specifier.startsWith('.') ? resolved(path.resolve(path.dirname(file), specifier)) : specifier,
  );
}

function resolved(target: string): string {
  return existsSync(`${target}.ts`) ? `${target}.ts` : path.join(target, 'index.ts');
}

function reachedFrom(file: string, seen = new Set<string>()): Set<string> {
  if (!seen.has(file)) {
    seen.add(file);

    importedBy(file)
      .filter((imported) => path.isAbsolute(imported))
      .forEach((imported) => reachedFrom(imported, seen));
  }

  return seen;
}

function entriesExporting(name: string): string[] {
  return Object.keys(ENTRIES).filter((entry) => name in (ENTRIES[entry] ?? {}));
}

describe('the entries of the kernel', () => {
  it('reaches from the domain entry no file outside domain/, no package and no Node built-in', () => {
    const reached = [...reachedFrom(sourceOf('domain'))];
    const outside = reached.flatMap(importedBy).filter((imported) => !path.isAbsolute(imported));
    const folders = new Set(reached.map((file) => path.relative(SOURCES, file).split(path.sep)[0]));

    expect(outside).toEqual([]);
    expect([...folders].sort()).toEqual(['domain', 'domain.ts']);
  });

  it('loads no Node built-in with the application entry', () => {
    const loaded = [...reachedFrom(sourceOf('application'))].flatMap((file) =>
      [...readFileSync(file, 'utf8').matchAll(/^import (?!type )[^;]*?'(node:[^']+)'/gm)].map(([, name]) => name),
    );

    expect(loaded).toEqual([]);
  });

  it('exports from the root the names of the domain, and no other', () => {
    expect(Object.keys(root).sort()).toEqual(Object.keys(domain).sort());
    expect(Object.keys(root)).toContain('AggregateRoot');
    expect(Object.keys(root)).not.toContain('Clock');
  });

  it('exports from the root the domain entry alone: a type stays with its file', () => {
    expect(importedBy(sourceOf('index'))).toEqual([sourceOf('domain')]);
  });

  it('exports no name from two entries', () => {
    const names = new Set(Object.values(ENTRIES).flatMap((entry) => Object.keys(entry)));
    const twice = [...names].filter((name) => entriesExporting(name).length > 1);

    expect(twice).toEqual([]);
  });

  it('exports no file from two entries: a type lives in one entry as a value does', () => {
    const exported = Object.keys(ENTRIES).flatMap((entry) => importedBy(sourceOf(entry)));

    expect(exported.filter((file, index) => exported.indexOf(file) !== index)).toEqual([]);
  });

  it('shares with the declarations entry the one name it means to: the decorator of a repository beside its port', () => {
    const shared = Object.keys(declarations).filter((name) => entriesExporting(name).length > 0);

    expect(shared).toEqual(['Repository']);
  });

  it('publishes each entry in the exports map', () => {
    const manifest = JSON.parse(readFileSync(path.join(SOURCES, '..', 'package.json'), 'utf8')) as {
      exports: Record<string, unknown>;
    };

    const published = Object.keys(manifest.exports).map((entry) => (entry === '.' ? 'index' : entry.slice(2)));
    const entries = Object.keys(ENTRIES).filter((entry) => entry !== 'domain');

    expect(published.sort()).toEqual(['index', 'declarations', ...entries].sort());
  });
});
