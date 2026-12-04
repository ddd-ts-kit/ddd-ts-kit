import { describe, expect, it } from 'vitest';
import {
  forbiddenCall,
  forbiddenConstruction,
  forbiddenMember,
  forbiddenNamedImport,
  GLOBAL_OBJECTS,
  PURITY_TABLES,
  RULE_DESCRIPTIONS,
} from '../src';

const CLOCK = PURITY_TABLES['purity/no-system-clock'];
const RANDOMNESS = PURITY_TABLES['purity/no-ambient-randomness'];
const ENVIRONMENT = PURITY_TABLES['purity/no-environment'];

describe('the tables of the purity rules', () => {
  it('hold one table per rule, under its id, with what it says', () => {
    for (const [id, table] of Object.entries(PURITY_TABLES)) {
      expect(table.id).toBe(id);
      expect(RULE_DESCRIPTIONS[table.id]).toMatch(/domain\/ or application\//);
      expect(table.fix).not.toBe('');
    }

    expect(Object.keys(PURITY_TABLES)).toEqual([
      'purity/no-system-clock',
      'purity/no-ambient-randomness',
      'purity/no-environment',
    ]);
  });

  it('name the global object by each of its names', () => {
    expect(GLOBAL_OBJECTS).toEqual(['globalThis', 'window', 'self', 'global']);
  });
});

describe('what a purity table forbids', () => {
  it.each([
    [CLOCK, 'Date', 'now', 'Date.now'],
    [CLOCK, 'performance', 'timeOrigin', 'performance.timeOrigin'],
    [CLOCK, 'Date', 'UTC', undefined],
    [RANDOMNESS, 'Math', 'random', 'Math.random'],
    [RANDOMNESS, 'crypto', 'randomBytes', 'crypto.randomBytes'],
    [RANDOMNESS, 'crypto', 'subtle', undefined],
    [ENVIRONMENT, 'process', 'env', 'process.env'],
    [ENVIRONMENT, 'process', 'version', undefined],
    // Every member of console gives the access.
    [ENVIRONMENT, 'console', 'table', 'console.table'],
    [ENVIRONMENT, 'console', undefined, undefined],
    // A name every object answers by itself is no entry of the table.
    [ENVIRONMENT, 'constructor', 'name', undefined],
    [ENVIRONMENT, 'invoice', 'env', undefined],
  ])('reads the member %o.%s.%s as %s', (table, object, property, named) => {
    expect(forbiddenMember(table, object, property)).toBe(named);
  });

  it('names the call of a global the table forbids', () => {
    expect(forbiddenCall(CLOCK, 'Date')).toBe('Date()');
    expect(forbiddenCall(ENVIRONMENT, 'fetch')).toBe('fetch()');
    expect(forbiddenCall(RANDOMNESS, 'randomUUID')).toBe('randomUUID()');
    expect(forbiddenCall(CLOCK, 'fetch')).toBeUndefined();
  });

  it('names a construction the table forbids: always, or only when nothing is given to the constructor', () => {
    expect(forbiddenConstruction(ENVIRONMENT, 'WebSocket', true)).toBe('new WebSocket');
    expect(forbiddenConstruction(ENVIRONMENT, 'WebSocket', false)).toBe('new WebSocket');
    expect(forbiddenConstruction(CLOCK, 'Date', false)).toBe('new Date() without argument');
    expect(forbiddenConstruction(CLOCK, 'Date', true)).toBeUndefined();
    expect(forbiddenConstruction(CLOCK, 'Invoice', false)).toBeUndefined();
  });

  it('names an export imported by name the table forbids, with or without the node: prefix', () => {
    expect(forbiddenNamedImport(RANDOMNESS, 'node:crypto', 'randomBytes')).toBe('randomBytes of "node:crypto"');
    expect(forbiddenNamedImport(RANDOMNESS, 'crypto', 'webcrypto')).toBe('webcrypto of "crypto"');
    expect(forbiddenNamedImport(RANDOMNESS, 'node:crypto', 'createHash')).toBeUndefined();
    expect(forbiddenNamedImport(ENVIRONMENT, 'node:crypto', 'randomBytes')).toBeUndefined();
    // A module named as every object answers by itself is no entry of the table.
    expect(forbiddenNamedImport(RANDOMNESS, 'constructor', 'name')).toBeUndefined();
  });
});
