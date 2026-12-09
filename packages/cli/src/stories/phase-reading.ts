import type { StoryPhase } from './story-phase';

/** What one phase read, before its state is said: `unread` when this checkout cannot tell, `met` being then true so that it holds no gate. */
export type PhaseReading = Omit<StoryPhase, 'state'> & { readonly unread?: true };
