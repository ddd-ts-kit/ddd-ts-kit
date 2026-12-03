import { acceptsMediaType } from './accepts-media-type';
import type { ContentExpectation } from './content-expectation';
import { contentMatches } from './content-matches';
import { FileError } from './file-error';

/** Enough bytes for every signature, and for a fair judgement of text. */
export const HEAD_BYTES = 4_096;

/**
 * Why a content is refused on its first bytes, `UNSUPPORTED_MEDIA_TYPE`: the media type it declares
 * is not an accepted one, or its bytes do not prove it. Nothing when they do. Only the first
 * `HEAD_BYTES` are read, whatever is given.
 */
export function mediaTypeRefusal(head: Uint8Array, expected: ContentExpectation): FileError | undefined {
  const proven =
    acceptsMediaType(expected.accepted, expected.mediaType) &&
    contentMatches(head.subarray(0, HEAD_BYTES), expected.mediaType, expected);

  return proven ? undefined : FileError.unsupportedMediaType(expected.mediaType, expected.accepted);
}
