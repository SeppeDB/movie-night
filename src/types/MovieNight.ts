import type { Film } from './Film';

/** What members can do now (analysis §2.2.1). A night never goes back to an earlier phase. */
export type NightPhase = 'SUGGESTING' | 'VOTING' | 'FINISHED';

/** A film that a member put forward for the night (Story_016). */
export interface Suggestion extends Film {
  id: string;
  /** `null` when that person's account was deleted. */
  suggestedBy: { id: string; name: string } | null;
}

/** The current night of a group (Story_016, ADR009). */
export interface MovieNight {
  id: string;
  phase: NightPhase;
  films: Suggestion[];
}
