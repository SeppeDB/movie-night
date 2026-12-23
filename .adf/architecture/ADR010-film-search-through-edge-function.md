# ADR010 — Film search with TMDB through a Supabase Edge Function

- **Status:** Accepted
- **Date:** 2026-12-23
- **Work item:** `movie-nights`
- **Traceability:** CAP-011, INT-FILM-001, AF-SUGGEST-001, AF-SUGGEST-004, NFR-SEC-004, C-10, C-11, DEC-027

## Context

- Members search TMDB for films. The TMDB token must not be in the app, the web build or the repository (NFR-SEC-004). Anything in an `EXPO_PUBLIC_*` value can be read by users.
- Only logged-in users may search (analysis §5.1).

## Decision

1. **One Edge Function, `search-films`**, in `supabase/functions/search-films/index.ts`. It receives the search text, calls TMDB's `GET /3/search/movie` and returns a short list with only `tmdbId`, `title`, `year`, `posterPath` and `synopsis`. Adult films are excluded.
2. **Login check:** the handler is wrapped in Supabase's `withSupabase({ auth: 'user' })`, with JWT verification left on. This helper also handles browser CORS. It needs asymmetric signing keys, which this project already uses (checked: ES256).
3. **Token:** TMDB's API Read Access Token is stored as the Edge Function secret `TMDB_TOKEN`.
4. **In the app:** `src/services/filmService.ts` calls the function. The search screen waits until typing pauses and needs at least 2 characters.
5. **Missing data:** a missing year, poster or synopsis is allowed. A film without a poster gets a placeholder; the title stands next to it.
6. **Posters** load straight from `https://image.tmdb.org/t/p/<size>` with React Native's `Image`. The poster size is chosen from TMDB's `/configuration` list during development.
7. **Naming the source (C-11):** a short "About" block on the Profile tab shows an approved TMDB logo and the required notice. The settings work item can move it to the settings screen. The README names TMDB too.

## Alternatives considered

| Option | Why not |
| --- | --- |
| Call TMDB from the app | Exposes the token. |
| Call TMDB from a SQL function | Makes a database connection wait on another website. |
| Own server | More to host and maintain for one request. |
| `expo-image` | Better caching, but an extra package that isn't needed for a few posters. |

## Consequences

- The developer creates a free TMDB account and token, sets `TMDB_TOKEN`, and deploys the function (Supabase dashboard or `npx supabase functions deploy search-films`).
- Edge Functions run on Deno. `supabase/functions` is excluded from the app's `tsconfig.json`. Jest tests the function's own code with an imitated TMDB and login check.
- TMDB is free for non-commercial use and has a limit of around 40 requests per second. A refusal is shown as "search unavailable" (AF-SUGGEST-004).
- A phone that shows posters contacts TMDB's image server directly.

**Changed during Story_015 (2026-12-23):** the placeholder shows a film icon instead of the title, which already stands next to it (Decision 5); the function is tested with Jest after all (Consequences).
