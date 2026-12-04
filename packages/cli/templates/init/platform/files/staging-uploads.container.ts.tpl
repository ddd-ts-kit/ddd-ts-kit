import type { Resolve } from '@ddd-ts-kit/di';
import { type BusMiddleware, FileKeys, FileStaging } from '@ddd-ts-kit/kernel/application';
import { fileUploadsMiddleware } from '@ddd-ts-kit/kernel/files';

/**
 * Stages the file a command carries (a `FileUpload`), after the permission and before the
 * transaction, so that no transaction waits while a client uploads. Resolved at each command
 * that carries a file: building the bus opens nothing.
 */
export function stagingUploads(resolve: Resolve): BusMiddleware {
  return fileUploadsMiddleware(() => ({ keys: resolve(FileKeys), staging: resolve(FileStaging) }));
}
