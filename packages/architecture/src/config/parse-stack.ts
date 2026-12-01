import { isRecord } from '../values/is-record';
import { text } from '../values/text';
import {
  ASSEMBLIES,
  DEPENDENCY_STATEMENTS,
  LITERAL_FORMS,
  REFUSAL_FORMS,
  SCHEMA_FORMS,
  STYLES,
  VALUE_FORMS,
  type Stack,
} from './stack';

/** Each choice a rule reads, a missing or a wrong one read as what a config written before the choice existed means. */
export function parseStack(value: unknown): Stack {
  const raw = isRecord(value) ? value : {};

  return {
    style: oneOf(STYLES, raw['style'], 'explicit'),
    assembly: oneOf(ASSEMBLIES, raw['assembly'], 'barrel'),
    dependencies: oneOf(DEPENDENCY_STATEMENTS, raw['dependencies'], 'listed'),
    refusals: oneOf(REFUSAL_FORMS, raw['refusals'], 'classes'),
    schemas: oneOf(SCHEMA_FORMS, raw['schemas'], 'per-route'),
    literals: oneOf(LITERAL_FORMS, raw['literals'], 'free'),
    values: oneOf(VALUE_FORMS, raw['values'], 'free'),
    orm: text(raw['orm'], 'drizzle'),
  };
}

function oneOf<T extends string>(values: readonly T[], candidate: unknown, fallback: T): T {
  return values.find((value) => value === candidate) ?? fallback;
}
