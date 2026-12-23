import { useCallback, useEffect, useState } from 'react';
import { searchFilms } from '../services/filmService';
import type { Film } from '../types/Film';

const MIN_QUERY_LENGTH = 2;
const TYPING_PAUSE_MS = 400;

interface FilmSearch {
  status: 'idle' | 'loading' | 'done' | 'error';
  films: Film[];
  error: string;
}

const IDLE: FilmSearch = { status: 'idle', films: [], error: '' };

/**
 * Searches films while the user types (Story_015, AC1, ADR010 §4).
 *
 * Waits until typing pauses and needs at least 2 characters. When the text changes, the answer
 * to an earlier search is ignored, so old results never replace newer ones.
 *
 * @returns The search result with its status, and `retry` to repeat a failed search.
 */
export function useFilmSearch(text: string) {
  const query = text.trim();
  const [search, setSearch] = useState<FilmSearch>(IDLE);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (query.length < MIN_QUERY_LENGTH) {
      setSearch(IDLE);
      return;
    }

    let isCurrent = true;
    const show = (next: FilmSearch) => {
      if (isCurrent) setSearch(next);
    };

    show({ status: 'loading', films: [], error: '' });
    const timer = setTimeout(async () => {
      try {
        show({ status: 'done', films: await searchFilms(query), error: '' });
      } catch (e) {
        show({ status: 'error', films: [], error: e instanceof Error ? e.message : 'Something went wrong.' });
      }
    }, TYPING_PAUSE_MS);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [query, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  return { ...search, retry };
}
