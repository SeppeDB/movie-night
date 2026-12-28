import type { Film } from './Film';

/** What members can do now (analysis §2.2.1). A night never goes back to an earlier phase. */
export type NightPhase = 'SUGGESTING' | 'VOTING' | 'FINISHED';

/** A film that a member put forward for the night (Story_016). */
export interface Suggestion extends Film {
  id: string;
  /** `null` when that person's account was deleted. */
  suggestedBy: { id: string; name: string } | null;
  /** Yes (`true`) or no (`false`) of the logged-in member, `null` without a vote (Story_018). */
  myVote: boolean | null;
  /** Number of yes votes, `null` until the voting has ended (Story_019). */
  yesVotes: number | null;
}

/** The current night of a group (Story_016, ADR009). */
export interface MovieNight {
  id: string;
  phase: NightPhase;
  /** The winning film. `null` until the voting has ended, and when nobody said yes (Story_019). */
  winnerId: string | null;
  memberCount: number;
  /** Members who voted on every film. How they voted stays secret (Story_018, BR-VOTE-004). */
  membersDone: number;
  /** In the order they were suggested; after the voting the winner first, then by yes votes. */
  films: Suggestion[];
}
