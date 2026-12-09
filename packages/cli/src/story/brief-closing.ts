import { gistOf } from '../workspace/gist-of';
import { type MarkerGroup, markerGroups } from './marker-groups';
import { ownersOf } from './owners-of';
import type { OpenRow, StoryClosing } from './story-closing';

/** A group of markers in brief: the reason and the fix once, each marker as its place and its first words. */
interface BriefGroup extends Omit<MarkerGroup, 'markers'> {
  readonly markers: readonly { readonly file: string; readonly line: number; readonly gist: string }[];
}

/** `story-check --brief --json`: the closing with its markers grouped by kind and reason, its rows not done without their title, and the markers of other stories counted. */
export interface BriefClosing extends Omit<StoryClosing, 'open' | 'markers' | 'unattributed' | 'others'> {
  readonly brief: true;
  readonly open: readonly Omit<OpenRow, 'slice'>[];
  readonly markers: readonly BriefGroup[];
  readonly unattributed: readonly BriefGroup[];
  /** The markers of its contexts that belong to rows of other stories: how many, and which stories. */
  readonly others: { readonly count: number; readonly stories: readonly string[] };
}

/**
 * The closing a caller reads in few tokens: a marker keeps its `file:line` and the first words of
 * its text, as `todo --brief` cuts them (the file holds the rest), what a group of markers
 * shares, the kind, why they are the story's and the fix, is said once for the group, and a row
 * not done is its id, its context and its status (the plan holds its title).
 */
export function briefClosing(closing: StoryClosing): BriefClosing {
  return {
    ...closing,
    brief: true,
    open: closing.open.map(({ id, context, status }) => ({ id, context, status })),
    markers: markerGroups(closing.markers).map(briefGroup),
    unattributed: markerGroups(closing.unattributed).map(briefGroup),
    others: { count: closing.others.length, stories: ownersOf(closing) },
  };
}

function briefGroup(group: MarkerGroup): BriefGroup {
  return {
    ...group,
    markers: group.markers.map(({ file, line, text }) => ({ file, line, gist: gistOf(text) })),
  };
}
