import { supabase } from './api';
import { GENERAL_ERROR, toUserError } from './errors';
import { requireConnection } from './requireConnection';
import type { Film } from '../types/Film';
import type { MovieNight } from '../types/MovieNight';

/**
 * Loads the current night of a group with its films (Story_016, ADR009).
 *
 * @throws With a message for the user, e.g. when they are not a member of the group.
 */
export async function getMovieNight(groupId: string): Promise<MovieNight> {
  await requireConnection();
  const { data, error } = await supabase.rpc('get_movie_night', { target_group: groupId });
  if (error !== null) throw toUserError(error);
  // Without a list of films the page would break, e.g. after a mistake in a later script (test defect D-9)
  if (!Array.isArray(data?.films)) throw new Error(GENERAL_ERROR);
  // `as`: supabase-js doesn't know the answer's type; `get_movie_night` builds exactly this shape
  return data as MovieNight;
}

/**
 * Adds a film to the group's night (Story_016, ADR009). The database checks the rules: at most
 * 3 films per member, no film twice, and only while the night is open for suggestions.
 *
 * @throws When the film is refused, with the reason for the user.
 */
export async function suggestFilm(groupId: string, film: Film): Promise<void> {
  await requireConnection();
  const { error } = await supabase.rpc('suggest_film', {
    target_group: groupId,
    film_id: film.tmdbId,
    film_title: film.title,
    film_year: film.year,
    film_poster_path: film.posterPath,
    film_synopsis: film.synopsis,
  });
  if (error !== null) throw toUserError(error);
}

/**
 * Removes a film from the night (Story_026, ADR009). The database checks the rules: only the member
 * who suggested it or the group owner, and only until the voting starts.
 *
 * @throws When it is refused, with the reason for the user.
 */
export async function removeSuggestion(suggestionId: string): Promise<void> {
  await requireConnection();
  const { error } = await supabase.rpc('remove_suggestion', { target_suggestion: suggestionId });
  if (error !== null) throw toUserError(error);
}

/**
 * Closes the list of films so the group can vote (Story_017, ADR009). The database checks the
 * rules: only the group owner, at least 2 films, and only once per night.
 *
 * @throws When it is refused, with the reason for the user.
 */
export async function startVoting(nightId: string): Promise<void> {
  await requireConnection();
  const { error } = await supabase.rpc('start_voting', { target_night: nightId });
  if (error !== null) throw toUserError(error);
}

/**
 * Saves the vote on one film (Story_018, ADR009). The database checks the rules: only members,
 * only while the voting is open, and one vote per film. The last missing vote of the group ends the
 * voting (Story_019).
 *
 * @param wantsToWatch Yes (`true`) or no (`false`).
 * @throws When it is refused or not saved, with the reason for the user.
 */
export async function castVote(suggestionId: string, wantsToWatch: boolean): Promise<void> {
  await requireConnection();
  const { error } = await supabase.rpc('cast_vote', {
    target_suggestion: suggestionId,
    wants_to_watch: wantsToWatch,
  });
  if (error !== null) throw toUserError(error);
}

/**
 * Ends the voting before everyone is done (Story_020, ADR009). Only the votes given so far count.
 * The database checks the rules: only the group owner, and only while the voting is open.
 *
 * @throws When it is refused, with the reason for the user.
 */
export async function endVoting(nightId: string): Promise<void> {
  await requireConnection();
  const { error } = await supabase.rpc('end_voting', { target_night: nightId });
  if (error !== null) throw toUserError(error);
}

/**
 * Replaces a finished night by an empty one (Story_021, ADR009). Its films and votes are deleted.
 * The database checks the rules: only the group owner, and only once per night.
 *
 * @throws When it is refused, with the reason for the user.
 */
export async function startNewNight(nightId: string): Promise<void> {
  await requireConnection();
  const { error } = await supabase.rpc('start_new_night', { target_night: nightId });
  if (error !== null) throw toUserError(error);
}
