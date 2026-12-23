import { withSupabase } from 'npm:@supabase/server@1';

const TMDB_SEARCH_URL = 'https://api.themoviedb.org/3/search/movie';
const TMDB_TIMEOUT_MS = 8000;
const MIN_QUERY_LENGTH = 2;
const MAX_QUERY_LENGTH = 100;

interface TmdbFilm {
  id: number;
  title: string;
  release_date?: string | null;
  poster_path?: string | null;
  overview?: string | null;
}

/**
 * Keeps only what the app needs from a TMDB film (Story_015, ADR010 §1).
 * TMDB leaves the year, poster or synopsis empty for some films; those become `null`.
 */
function toFilm(film: TmdbFilm) {
  const year = Number((film.release_date ?? '').slice(0, 4));
  return {
    tmdbId: film.id,
    title: film.title,
    year: year > 0 ? year : null,
    posterPath: film.poster_path ?? null,
    synopsis: film.overview ? film.overview : null,
  };
}

/**
 * Searches films by title at TMDB (Story_015, ADR010).
 *
 * Expects `{ query }` and answers `{ films }`. Answers 400 for an unusable query and 502 when
 * TMDB can't be reached or refuses. The TMDB token stays here, in the secret `TMDB_TOKEN`
 * (NFR-SEC-004), and is never part of an answer.
 */
async function searchFilms(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const query = typeof body?.query === 'string' ? body.query.trim() : '';
  if (query.length < MIN_QUERY_LENGTH || query.length > MAX_QUERY_LENGTH) {
    return Response.json({ error: 'Use 2 to 100 characters.' }, { status: 400 });
  }

  const params = new URLSearchParams({ query, include_adult: 'false' });
  try {
    const response = await fetch(`${TMDB_SEARCH_URL}?${params}`, {
      headers: { Authorization: `Bearer ${Deno.env.get('TMDB_TOKEN')}` },
      signal: AbortSignal.timeout(TMDB_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`TMDB answered ${response.status}`);

    const { results } = await response.json();
    return Response.json({ films: results.map(toFilm) });
  } catch (error) {
    // Visible in the function's logs in Supabase
    console.error('Film search failed:', error);
    return Response.json({ error: 'The film database is unavailable.' }, { status: 502 });
  }
}

// Only for logged-in users; this also handles requests from browsers (CORS)
export default { fetch: withSupabase({ auth: 'user' }, searchFilms) };
