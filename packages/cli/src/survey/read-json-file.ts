import fs from 'node:fs';
import { parseJsonc } from '../check/alias/parse-jsonc';

const BYTE_ORDER_MARK = 0xfeff;

/** A JSON file as tsconfig allows it; undefined when it is missing or cannot be read. */
export function readJsonFile(file: string): Record<string, unknown> | undefined {
  try {
    const text = fs.readFileSync(file, 'utf8');

    return parseJsonc(text.charCodeAt(0) === BYTE_ORDER_MARK ? text.slice(1) : text);
  } catch {
    return undefined;
  }
}
