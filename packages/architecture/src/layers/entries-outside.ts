import type { Layer } from '../project/layer';

/** A layer that imports a package of the kit only when its allow-list names it. */
export type InnerLayer = Extract<Layer, 'domain' | 'application'>;

const ADAPTER = 'an authentication adapter';
const TEST_DOUBLES = 'test doubles';

/**
 * Entries of an allowed package of the kit that belong to an outer layer: an adapter, the wiring
 * of a container, test doubles, what the kernel holds for infrastructure. An allow-list that
 * names the package does not name them: domain/ and application/ import one only when the
 * allow-list names that entry itself.
 */
const OUTER_ENTRIES: Readonly<Record<string, string>> = {
  '@ddd-ts-kit/auth/jwt': ADAPTER,
  '@ddd-ts-kit/auth/passport': ADAPTER,
  '@ddd-ts-kit/auth/rebac': 'the relation-based authorizer and its tuple stores',
  '@ddd-ts-kit/auth/di': 'the wiring of authorization in a container',
  '@ddd-ts-kit/auth/testing': TEST_DOUBLES,
  '@ddd-ts-kit/kernel/testing': TEST_DOUBLES,
  '@ddd-ts-kit/kernel/infrastructure': 'the single-process adapters and the persistence helpers',
  '@ddd-ts-kit/kernel/event-sourcing': 'the event stores and what backs them',
  '@ddd-ts-kit/kernel/files': 'the file storage connectors and the staging over a storage',
  '@ddd-ts-kit/kernel/read-model': 'the read model stores and their rebuild',
};

/** The entry of the kernel a use case is written with: outer for the domain, which imports the root alone. */
const OUTER_FOR_THE_DOMAIN: Readonly<Record<string, string>> = {
  '@ddd-ts-kit/kernel/application': 'the ports and the messages of the use cases',
};

/** The entries of the packages of the kit that belong to a layer outside `layer`, each with what it holds. */
export function entriesOutside(layer: InnerLayer): Readonly<Record<string, string>> {
  return layer === 'domain' ? { ...OUTER_FOR_THE_DOMAIN, ...OUTER_ENTRIES } : OUTER_ENTRIES;
}
