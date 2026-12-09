import type { Remaining } from '../progress/remaining';
import type { StoryMarker } from './story-closing';

/** The kinds of marker, in the order a closing lists them. */
const ORDER: readonly Remaining['kind'][] = ['review', 'domain', 'platform', 'test'];

/** The markers of one kind that a story holds for the same reason: the reason and the fix are said once. */
export interface MarkerGroup {
  readonly kind: Remaining['kind'];
  /** Why they are the story's, or whose they may be. */
  readonly why: string;
  /** The other stories with a row not done in a context of these markers. */
  readonly sharedWith: readonly string[];
  /** What settles each. */
  readonly fix: string;
  readonly markers: readonly StoryMarker[];
}

/** The markers by kind, in the order of a closing, then by reason, in the order the reasons first appear. */
export function markerGroups(markers: readonly StoryMarker[]): MarkerGroup[] {
  return ORDER.flatMap((kind) => {
    const ofKind = markers.filter((marker) => marker.kind === kind);

    return [...new Set(ofKind.map((marker) => marker.why))].flatMap((why) => {
      const held = ofKind.filter((marker) => marker.why === why);
      const sharedWith = [...new Set(held.flatMap((marker) => marker.sharedWith))].sort();

      return held.slice(0, 1).map(({ fix }) => ({ kind, why, sharedWith, fix, markers: held }));
    });
  });
}
