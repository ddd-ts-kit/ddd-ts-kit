import type { InspectionLimits } from './inspection-limits';
import { mediaTypeRefusal } from './media-type-refusal';
import { sizeRefusal } from './size-refusal';

/**
 * For a use case that holds a content in memory, before it stages it or reads it: refuses one
 * larger than `maxBytes` (`FILE_TOO_LARGE`), and one whose first bytes do not prove the media
 * type it declares, among the accepted ones (`UNSUPPORTED_MEDIA_TYPE`). The checks a content that
 * streams goes through in `FileInspection`, on bytes already held. Answers the content.
 */
export function assertContent(content: Uint8Array, limits: InspectionLimits): Uint8Array {
  const { maxBytes, expected } = limits;

  const refusal =
    sizeRefusal(content.length, maxBytes) ?? (expected === undefined ? undefined : mediaTypeRefusal(content, expected));

  if (refusal !== undefined) {
    throw refusal;
  }

  return content;
}
