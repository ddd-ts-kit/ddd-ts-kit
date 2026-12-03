import { FileError } from './file-error';

/** Why a content of that many bytes is refused, `FILE_TOO_LARGE` beyond the ceiling; nothing when it fits or no ceiling is set. */
export function sizeRefusal(size: number, maxBytes: number | undefined): FileError | undefined {
  return maxBytes !== undefined && size > maxBytes ? FileError.tooLarge(maxBytes) : undefined;
}
