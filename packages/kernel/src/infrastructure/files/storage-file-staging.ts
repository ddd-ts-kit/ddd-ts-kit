import { Writable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { errorReportOf } from '../../application/error-reporting/error-report-of';
import { reportOnce } from '../../application/error-reporting/report-once';
import { assertFinalKey } from '../../application/files/assert-final-key';
import type { ContentExpectation } from '../../application/files/content-expectation';
import { contentRuleDefects } from '../../application/files/content-rule-defects';
import { FileError } from '../../application/files/file-error';
import type { FileSource } from '../../application/files/file-source';
import { mediaTypeOf } from '../../application/files/media-type-of';
import type { PendingUpload } from '../../application/files/pending-upload';
import type { PendingUploadLink } from '../../application/files/pending-upload-link';
import type { PutOptions } from '../../application/files/put-options';
import { STAGING_PREFIX, stagedKeyOf } from '../../application/files/staged-key-of';
import type { StoredFile } from '../../domain/stored-file';
import type { UploadUrlOptions } from '../../application/files/upload-url-options';
import type { ErrorReporter } from '../../application/ports/error-reporter';
import type { FileScanner } from '../../application/ports/file-scanner';
import { FileStaging } from '../../application/ports/file-staging';
import type { FileStorage } from '../../application/ports/file-storage';
import { afterCommit } from '../domain-events/after-commit';
import { atCommit } from '../domain-events/at-commit';
import { FileInspection } from './file-inspection';

/**
 * The staging of files over a `FileStorage`: what is staged sits under `staging/` of the storage,
 * a promotion is a move, registered with the unit of work in progress.
 */
export class StorageFileStaging extends FileStaging {
  constructor(
    private readonly storage: FileStorage,
    private readonly scanner: FileScanner,
    private readonly reporter: ErrorReporter,
  ) {
    super();
  }

  async stage(key: string, content: FileSource, options: PutOptions): Promise<StoredFile> {
    const staged = await this.storage.put(stagedKeyOf(assertFinalKey(key)), content, options);

    return this.scanned({ ...staged, key });
  }

  async uploadUrl(
    key: string,
    options: UploadUrlOptions & Pick<ContentExpectation, 'accepted' | 'text' | 'contentRules'>,
  ): Promise<PendingUploadLink> {
    const { expiresInSeconds, mediaType, maxBytes, accepted, text, contentRules } = options;
    const [defect] = contentRuleDefects(options);

    if (defect !== undefined) {
      throw new Error(`The upload of "${key}" can receive no file: ${defect}`);
    }

    const link = await this.storage.signedUploadUrl(stagedKeyOf(assertFinalKey(key)), {
      expiresInSeconds,
      mediaType,
      maxBytes,
    });

    const rules = { ...(text === undefined ? {} : { text }), ...(contentRules === undefined ? {} : { contentRules }) };

    return { link, pending: { key, mediaType: mediaTypeOf(mediaType), accepted, maxBytes, ...rules } };
  }

  async confirm(pending: PendingUpload): Promise<StoredFile> {
    const { key, maxBytes } = pending;
    const content = await this.storage.get(stagedKeyOf(assertFinalKey(key)));

    if (content === undefined) {
      throw FileError.notFound(key);
    }

    const inspection = new FileInspection({ maxBytes, expected: pending });

    await pipeline(content.stream, inspection, sink()).catch(async (error: unknown) => {
      await this.discard(key);
      throw error;
    });

    return this.scanned({
      key,
      size: inspection.size,
      mediaType: mediaTypeOf(pending.mediaType),
      checksum: inspection.checksum,
    });
  }

  promoteOnCommit(key: string): Promise<void> {
    return atCommit({ apply: () => this.promote(key), undo: () => this.returnToStaging(key) });
  }

  async promote(key: string): Promise<void> {
    if ((await this.storage.stat(stagedKeyOf(assertFinalKey(key)))) !== undefined) {
      await this.storage.move(stagedKeyOf(key), key);

      return;
    }

    if ((await this.storage.stat(key)) === undefined) {
      throw FileError.notFound(key);
    }
  }

  deleteAfterCommit(key: string): Promise<void> {
    return afterCommit(async () => {
      await this.storage.delete(key).catch((error: unknown) => {
        reportOnce(this.reporter, error, errorReportOf(error, { origin: 'process', operation: 'delete stored file' }));
      });
    });
  }

  discard(key: string): Promise<void> {
    return this.storage.delete(stagedKeyOf(key));
  }

  async purge(olderThan: Date): Promise<number> {
    let purged = 0;

    for await (const file of this.storage.list(STAGING_PREFIX)) {
      if (file.lastModified < olderThan) {
        await this.storage.delete(file.key);
        purged += 1;
      }
    }

    return purged;
  }

  /** A transaction rolled back after the promotion: the file goes back where the purge finds it; a failure is reported. */
  private async returnToStaging(key: string): Promise<void> {
    await this.storage.move(key, stagedKeyOf(key)).catch((error: unknown) => {
      reportOnce(
        this.reporter,
        error,
        errorReportOf(error, { origin: 'process', operation: 'return file to staging' }),
      );
    });
  }

  private async scanned(file: StoredFile): Promise<StoredFile> {
    const verdict = await this.scanner.scan(file, async () => {
      const content = await this.storage.get(stagedKeyOf(file.key));

      if (content === undefined) {
        throw FileError.notFound(file.key);
      }

      return content.stream;
    });

    if (!verdict.accepted) {
      await this.discard(file.key);
      throw FileError.rejected(file.key, verdict.reason);
    }

    return file;
  }
}

function sink(): Writable {
  return new Writable({ write: (_chunk, _encoding, done) => done() });
}
