import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { getMovieNight } from '../services/movieNightService';
import type { MovieNight } from '../types/MovieNight';

/**
 * The current night of a group, kept up to date without live updates (Story_016,
 * BR-NIGHT-002, ADR009 §4).
 *
 * Loads when the screen gets focus, so also after suggesting a film, and when the app returns to
 * the foreground while the screen is open. The previous night stays while loading, and also when
 * that fails. Only the answer to the last request counts, so a slow older one never replaces it.
 *
 * @returns The night (`null` until loaded), an error message or an empty string, and `reload`,
 *   which gives the loaded night, or `null` when loading failed.
 */
export function useMovieNight(groupId: string) {
  const [night, setNight] = useState<MovieNight | null>(null);
  const [error, setError] = useState('');
  const lastRequest = useRef(0);

  const reload = useCallback(async () => {
    lastRequest.current += 1;
    const request = lastRequest.current;
    setError('');
    try {
      const latest = await getMovieNight(groupId);
      if (request === lastRequest.current) setNight(latest);
      return latest;
    } catch (e) {
      if (request === lastRequest.current) {
        setError(e instanceof Error ? e.message : 'Could not load the movie night.');
      }
      return null;
    }
  }, [groupId]);

  useFocusEffect(
    useCallback(() => {
      reload();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') reload();
      });
      return () => subscription.remove();
    }, [reload])
  );

  return { night, error, reload };
}
