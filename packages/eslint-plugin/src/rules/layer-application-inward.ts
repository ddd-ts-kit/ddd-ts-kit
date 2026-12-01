import type { Config, ContextLocation, ImportTarget, Layer } from '@ddd-ts-kit/architecture';
import { DECLARATIONS_ENTRY } from '../support/declarations/declaration-reader';
import { isDeclaredStyle } from '../support/declarations/is-declared-style';
import { defineRule } from '../support/rule/define-rule';
import { describeTarget } from '../support/imports/describe-target';
import { importListener } from '../support/imports/import-listener';
import { inLayer } from '../support/imports/in-layer';
import { OUTSIDE_CONCERN_MESSAGE } from '../support/outside-concerns/outside-concern-message';
import { judgePackage } from '../support/outside-concerns/judge-package';
import { OUTER_ENTRY_MESSAGE } from '../support/outside-concerns/outer-entry';
import { isBackgroundJobFile } from '../support/scheduling/is-background-job-file';

const INWARD: readonly Layer[] = ['domain', 'application', 'published-language'];

export const layerApplicationInward = defineRule<'package' | 'entry' | 'outsideConcern' | 'builtin' | 'outward'>({
  id: 'layer/application-inward',
  type: 'problem',
  recommended: 'error',
  description:
    'application/ imports domain/, application/, published languages and the allowed kernel packages: never infrastructure/, presentation/, a framework or a driver. A background job (application/background/*.background-job.ts) also imports @ddd-ts-kit/validation and the validation library of the stack, for the schema of its payload.',
  messages: {
    outsideConcern: OUTSIDE_CONCERN_MESSAGE,
    entry: OUTER_ENTRY_MESSAGE,
    package:
      'The application layer imports the package "{{name}}". Declare a port (an abstract class) in application/ports named after the need, implement it with "{{name}}" in infrastructure/, and bind it in {{context}}.module.ts (in the declared style, declare the adapter with `@Adapter`).',
    builtin:
      'The application layer imports the Node built-in "{{name}}". Hide the I/O behind a port in application/ports and implement it in infrastructure/external.',
    outward:
      'The application layer imports {{target}}. Depend on a port, the abstract class of application/ports or of domain/repositories, instead, and let the module file, or the declaration of the adapter, bind it.',
  },
  create({ file, report }) {
    const here = inLayer(file, 'application');

    if (here === undefined) {
      return {};
    }

    const allowed = allowedPackages(file.path, here, file.config);
    const declares = isDeclaredStyle(file);

    return importListener(file, ({ node, target, specifier }) => {
      // Declarations are pure metadata: a declared use case imports them whatever the allow-list says.
      if (declares && specifier === DECLARATIONS_ENTRY) {
        return;
      }

      if (target.kind === 'package') {
        const judgment = judgePackage('The application layer', { name: target.name, specifier }, allowed);

        if (judgment !== undefined) {
          report({ node, messageId: judgment.messageId, data: { ...judgment.data, context: here.context } });
        }
      } else if (target.kind === 'builtin') {
        report({ node, messageId: 'builtin', data: { name: specifier } });
      } else if (pointsOutward(here, target)) {
        report({ node, messageId: 'outward', data: { target: describeTarget(target) } });
      }
    });
  },
});

/**
 * A stored payload outlives the deploy that enqueued it, like the payload of an integration
 * event: a background job declares its schema with the validation library of the stack.
 */
function allowedPackages(path: string, here: ContextLocation, config: Config): readonly string[] {
  const configured = config.applicationAllowedPackages;

  return isBackgroundJobFile(path, here) ? [...configured, ...config.payloadSchemaPackages] : configured;
}

function pointsOutward(here: ContextLocation, target: Extract<ImportTarget, { kind: 'file' }>): boolean {
  const there = target.location;

  if (there.area === 'shared-kernel') {
    return false;
  }

  if (there.area !== 'context') {
    return true;
  }

  // Another context: the context/* rules decide.
  return there.context === here.context && !INWARD.includes(there.layer);
}
