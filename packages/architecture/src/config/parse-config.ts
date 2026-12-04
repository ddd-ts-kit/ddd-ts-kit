import { isRecord } from '../values/is-record';
import { mapEntries } from '../values/map-entries';
import { strings } from '../values/strings';
import { text } from '../values/text';
import type { Config } from './config';
import { confinedDirectories } from './confined-directories';
import { defaultAllowedPackages } from './default-allowed-packages';
import { DEFAULT_IMPORT_ALIAS } from './default-import-alias';
import { parseBusinessNames } from './parse-business-names';
import { parseContext } from './parse-context';
import { parseLimits } from './parse-limits';
import { parseOnePerFile } from './parse-one-per-file';
import { parseRuleSetting } from './parse-rule-setting';
import { parseSdk } from './parse-sdk';
import { parseStack } from './parse-stack';
import { parseStandardInterfaces } from './parse-standard-interfaces';
import { payloadSchemaPackagesOf } from './payload-schema-packages-of';
import { UNWRITTEN_IMPORT_EXTENSION } from './unwritten-import-extension';

/**
 * What a written `ddd-ts-kit.config.json` says of the architecture. Tolerant on purpose, and it
 * never throws: a malformed value is read as its default and a directory that leads out of the
 * project as the default one, which `ddd-ts-kit check` reports as `config/valid` with a line
 * number. An analyzer must not stop on what another tool reports.
 */
export function parseConfig(raw: unknown): Config {
  const source = isRecord(raw) ? raw : {};
  const validation = isRecord(source['stack']) ? text(source['stack']['validation'], 'zod') : 'zod';
  const defaults = defaultAllowedPackages(validation);

  return {
    ...confinedDirectories(source),
    importAlias: text(source['importAlias'], DEFAULT_IMPORT_ALIAS),
    importExtension: text(source['importExtension'], UNWRITTEN_IMPORT_EXTENSION),
    stack: parseStack(source['stack']),
    contexts: mapEntries(source['contexts'], parseContext),
    rules: mapEntries(source['rules'], parseRuleSetting),
    domainAllowedPackages: strings(source['domainAllowedPackages'], defaults.domainAllowedPackages),
    applicationAllowedPackages: strings(source['applicationAllowedPackages'], defaults.applicationAllowedPackages),
    publishedLanguageAllowedPackages: strings(
      source['publishedLanguageAllowedPackages'],
      defaults.publishedLanguageAllowedPackages,
    ),
    payloadSchemaPackages: payloadSchemaPackagesOf(validation),
    limits: parseLimits(source['limits']),
    onePerFile: parseOnePerFile(source['onePerFile']),
    standardInterfaces: parseStandardInterfaces(source['standardInterfaces']),
    businessNames: parseBusinessNames(source['businessNames']),
    sdk: parseSdk(source['sdk']),
  };
}
