import type { StoredFile } from '../../domain/stored-file';
import type { ContentExpectation } from '../files/content-expectation';
import type { FileSource } from '../files/file-source';
import type { PendingUpload } from '../files/pending-upload';
import type { PendingUploadLink } from '../files/pending-upload-link';
import type { PutOptions } from '../files/put-options';
import type { UploadUrlOptions } from '../files/upload-url-options';

/**
 * Keeps the storage consistent with the database, which a write to the storage cannot join in a
 * transaction. A file is staged first (under `staging/`, scanned, where nothing reads), before
 * the unit of work opens when it comes from a client. The handler records its reference, under
 * its final key, in the aggregate it saves, and asks for `promoteOnCommit`: the file moves to its
 * key as the last step of the transaction, and back to `staging/` if the transaction rolls back.
 * So a committed row never points into `staging/`, and every staged file is an orphan (a refused
 * command, a rollback, an upload never confirmed) that `purge` removes on a schedule.
 * `StorageFileStaging` of `@ddd-ts-kit/kernel/files` implements it over a `FileStorage`.
 */
export abstract class FileStaging {
  static {
    Object.defineProperty(this, 'tokenKey', { value: 'kernel.FileStaging' });
  }

  /** Writes the content under the staged key, then has it scanned; a refused file is removed and `FILE_REJECTED` thrown. */
  abstract stage(key: string, content: FileSource, options: PutOptions): Promise<StoredFile>;

  /**
   * A request the client sends the file with, straight to the staged key, and the grant to keep
   * on the server (on the aggregate that awaits the file) for `confirm` to read back. The grant
   * carries the text rule and the content rules stated with the accepted media types; an accepted
   * type no content could prove is a defect of the caller, thrown here and never signed.
   */
  abstract uploadUrl(
    key: string,
    options: UploadUrlOptions & Pick<ContentExpectation, 'accepted' | 'text' | 'contentRules'>,
  ): Promise<PendingUploadLink>;

  /**
   * Reads a file uploaded straight to the staged key of a grant the server kept: its size against
   * the cap of the grant, its media type on its bytes, its checksum, the scan. A file that fails
   * is discarded.
   */
  abstract confirm(pending: PendingUpload): Promise<StoredFile>;

  /**
   * Moves the staged file to its key as the last step of the unit of work in progress, so that
   * the commit and the file land together: a promotion that fails rolls the command back, and a
   * transaction that rolls back after it returns the file to `staging/`. At once outside of any.
   */
  abstract promoteOnCommit(key: string): Promise<void>;

  /** Moves the staged file to its key. Promoting twice is not an error; a key staged nowhere and stored nowhere is `FILE_NOT_FOUND`. */
  abstract promote(key: string): Promise<void>;

  /** Deletes a stored file once the unit of work in progress has committed, the one its aggregate no longer references; a failure is reported. */
  abstract deleteAfterCommit(key: string): Promise<void>;

  /** Removes a staged file, one a command will not record. */
  abstract discard(key: string): Promise<void>;

  /**
   * Removes the staged files older than the instant; answers how many. Each is an orphan: no
   * committed row points into `staging/`, since a promotion lands with its commit.
   */
  abstract purge(olderThan: Date): Promise<number>;
}
