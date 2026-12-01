import { ownEntry } from '../../config/values/own-entry';
import { labelKind } from '../concept-kind';

export const aclKind = labelKind({
  name: 'acl',
  summary: 'An anti-corruption translator for the model of another context or system, and its spec.',
  role: { what: 'upstream', strip: ['translator'] },
  positional: 'upstreamOrSystemName',
  outputs: (name) => [
    ['acl/translator.ts.tpl', `infrastructure/anti-corruption/${name.kebab}.translator.ts`],
    ['acl/translator.spec.ts.tpl', `test/integration/${name.kebab}.translator.spec.ts`],
  ],
  next: (name, scope) => {
    const { contexts } = scope.config;

    const relationship = ownEntry(contexts, scope.context.kebab)?.upstreams.find(
      (candidate) => candidate.context === name.kebab,
    )?.relationship;

    if (ownEntry(contexts, name.kebab) === undefined || relationship === 'anti-corruption-layer') {
      return undefined;
    }

    const upstreams = `contexts.${scope.context.kebab}.upstreams`;

    return relationship === undefined
      ? `"${name.kebab}" is a context of this project: declare it in ${upstreams} with the relationship "anti-corruption-layer".`
      : `"${name.kebab}" is already an upstream of ${scope.context.kebab}, under the relationship "${relationship}": change it to "anti-corruption-layer" in ${upstreams} if ${scope.context.kebab} now translates everything it reads of it.`;
  },
});
