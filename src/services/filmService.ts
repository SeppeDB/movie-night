import { supabase } from './api';
import { requireConnection } from './requireConnection';
import type { Film } from '../types/Film';

/**
 * Searches films by title through the Edge Function `search-films`, which keeps the TMDB
 * token out of the app (Story_015, ADR010).
 *
 * @throws When the search is unavailable, with a message for the user.
 */
export async function searchFilms(query: string): Promise<Film[]> {
  await requireConnection();
  const { data, error } = await supabase.functions.invoke('search-films', { body: { query } });
  // Also an error when there is no list of films, e.g. after a wrong deployment (test defect D-6)
  if (error !== null || !Array.isArray(data?.films)) {
    throw new Error('Searching for films is not possible right now.');
  }
  return data.films;
}

/**
 * Web address of a poster at TMDB (Story_015, ADR010 §6).
 *
 * @param width Width in pixels, one that TMDB offers: 185 is sharp enough for a small poster on a
 *   phone, 500 for a large one (Story_018).
 */
export function posterUrl(posterPath: string, width: 185 | 500 = 185): string {
  return `https://image.tmdb.org/t/p/w${width}${posterPath}`;
}
