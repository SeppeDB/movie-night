import { useCallback } from 'react';
import { getMovieNight } from '../services/movieNightService';
import { useCachedData } from './useCachedData';

/**
 * The current night of a group, kept up to date without live updates (Story_016,
 * BR-NIGHT-002, ADR009 §4), and still readable offline (Story_007).
 *
 * @returns The night (`null` until loaded), an error message or an empty string, and `reload`,
 *   which gives the loaded night, or `null` when loading failed.
 */
export function useMovieNight(groupId: string) {
  const load = useCallback(() => getMovieNight(groupId), [groupId]);
  const { data: night, error, reload } = useCachedData(`night:${groupId}`, load);

  return { night, error, reload };
}
