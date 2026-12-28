import { useRef, useState } from 'react';
import { castVote } from '../services/movieNightService';
import { useMovieNight } from './useMovieNight';

// Longer than the time between the two taps of a double tap
const NEW_FILM_PAUSE_MS = 500;

/**
 * Voting on a group's films one by one (Story_018, ADR009).
 *
 * Starts at the first film without a vote, so a member who stopped halfway continues with the
 * remaining films (AC2). Only one vote is saved at a time. After the last vote, and after a
 * refused one, the night is loaded again before the buttons work again. A vote can't be changed, so
 * taps right after a new film appears are ignored: they were meant for the previous film. A swipe
 * can't be, because `SwipeCard` checks that itself (R-61).
 *
 * @returns The night with its error and `reload`, the `film` to vote on (`null` when done), its
 *   `position` in the list, the `choice` being saved (`null` when idle), and `vote`, which gives
 *   `false` for an ignored tap and throws with a message for the user when the vote isn't saved.
 */
export function useVoting(groupId: string) {
  const { night, error, reload } = useMovieNight(groupId);
  const [votedIds, setVotedIds] = useState<string[]>([]);
  const [choice, setChoice] = useState<boolean | null>(null);
  // Two quick taps can both arrive before the screen shows the first one
  const isSaving = useRef(false);
  const savedAt = useRef(0);

  const films = night?.films ?? [];
  const remaining = films.filter(({ id, myVote }) => myVote === null && !votedIds.includes(id));
  const film = remaining[0] ?? null;

  const vote = async (wantsToWatch: boolean, isSwipe = false) => {
    if (film === null || isSaving.current) return false;
    if (!isSwipe && Date.now() - savedAt.current < NEW_FILM_PAUSE_MS) return false;
    isSaving.current = true;
    setChoice(wantsToWatch);
    try {
      await castVote(film.id, wantsToWatch);
      // Loads how many members are done, or the winner
      if (remaining.length === 1) await reload();
    } catch (e) {
      // The voting may have ended, or only the answer got lost and this vote is saved after all
      const latest = await reload();
      const isSaved = latest?.films.some(({ id, myVote }) => id === film.id && myVote === wantsToWatch);
      if (!isSaved) throw e;
    } finally {
      isSaving.current = false;
      savedAt.current = Date.now();
      setChoice(null);
    }
    setVotedIds((ids) => [...ids, film.id]);
    return true;
  };

  return { night, error, reload, film, position: films.length - remaining.length + 1, choice, vote };
}
