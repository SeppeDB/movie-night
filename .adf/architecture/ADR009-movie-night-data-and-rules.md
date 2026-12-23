# ADR009 — Movie nights: data and rules in the database, reached through SQL functions

- **Status:** Accepted
- **Date:** 2026-12-23
- **Work item:** `movie-nights`
- **Traceability:** CAP-010, CAP-011, CAP-012, CAP-014, CAP-015, CAP-016; INV-NIGHT-001…003, INV-SUGGEST-001/002, INV-VOTE-001; DEC-017…020, DEC-024, DEC-026; OQ-002…009, OQ-012

## Context

- Several members act on the same night at once, so limits, phases and ownership must be checked where the data is kept (analysis §4.1).
- Votes are private: during voting members only see how many members are done, afterwards only the yes votes per film (OQ-009).
- Groups already work this way: changes go through `security definer` SQL functions (`002_group_management.sql`).

## Decision

### 1. Tables (`supabase/003_movie_nights.sql`)

| Table | Key columns | Notes |
| --- | --- | --- |
| `movie_nights` | `id`, `group_id` (**unique**, cascade), `phase` (`SUGGESTING` / `VOTING` / `FINISHED`), `voting_started_at`, `finished_at`, `winner_id` | The unique `group_id` guarantees one current night per group |
| `movie_suggestions` | `id`, `night_id` (cascade), `tmdb_id`, `title`, `year`, `poster_path`, `synopsis`, `suggested_by`, `yes_votes` | Unique (`night_id`, `tmdb_id`); `yes_votes` stays empty until the night is finished |
| `movie_votes` | `suggestion_id` (cascade), `user_id`, `wants_to_watch`, `voted_at` | Primary key (`suggestion_id`, `user_id`) |

- A trigger creates a night for every new group, and the script adds one for every existing group (BR-NIGHT-001).
- Starting a new night **deletes the finished one** and creates a fresh one. There is no history to keep (DEC-024), and TMDB data may not be stored for longer than 6 months.

### 2. Access only through functions

Row Level Security is on **without any policies**, and the app gets no rights on the tables. It can only call these functions, each of which checks membership or ownership itself:

| Function | Who | Does |
| --- | --- | --- |
| `get_movie_night(target_group)` | Member | Returns the whole state in one call: phase, films, the caller's own votes, how many members are done, winner and yes votes (only when finished) |
| `suggest_film(target_group, …film)` | Member | Phase, limit of 3, duplicate |
| `remove_suggestion(target_suggestion)` | Suggester or owner | Only while suggesting |
| `start_voting(target_night)` | Owner | At least 2 films; notifies the others (ADR011) |
| `cast_vote(target_suggestion, wants_to_watch)` | Member | Saves the vote; ends the night when it was the last one missing |
| `undo_last_vote(target_night)` | Member | Removes the caller's most recent vote while voting is open |
| `end_voting(target_night)` | Owner | Ends the night early |
| `start_new_night(target_night)` | Owner | Only when finished |

Owner and night functions take the night's id, so tapping twice, or acting on an outdated screen, never affects a newer night.

### 3. Ending a night

- One internal function does everything in one transaction: count the yes votes into `yes_votes`, pick the winner (most yes votes, `random()` between equals, none if there is no yes) and set `FINISHED`. The outcome is stored, so it stays the same for everyone.
- Every changing function first locks the night's row. Two last votes at the same moment are handled one after the other, so the night always ends exactly once.
- A trigger on leaving or removing a member deletes that member's votes if voting is open, and then checks whether everyone who is left is done (OQ-005). It does nothing when the group is being deleted or has no members left.
- Films of someone who leaves stay in the list. The owner can remove them until voting starts.

### 4. In the app

- `src/services/movieNightService.ts` wraps the functions, with types in `src/types/MovieNight.ts`.
- `src/hooks/useMovieNight.ts` loads the night when the group gets focus, when the app returns to the foreground and on pull to refresh. No live updates (OQ-012).
- After a refused action the app shows the message and reloads the night.
- `getMovieNight` uses the read-through cache and changes require a connection, as ADR003 prescribes.

## Alternatives considered

| Option | Why not |
| --- | --- |
| Tables readable through RLS policies, as groups do | Hiding votes while still showing progress needs extra functions anyway; one function gives one consistent state. |
| Rules only in the app | Can be bypassed, and breaks when two people act at once. |
| Keep old nights with an "is current" marker | Only useful for a history, which is out of scope. |
| Supabase Realtime | Not wanted for now (OQ-012). |
| Calculate the result each time it is shown | A tie could give a different winner per member, and the result could change when someone leaves. |

## Consequences

- The developer runs `003_movie_nights.sql` once in the Supabase SQL Editor.
- `suggest_film` stores details sent by the app. It limits text lengths and only accepts a TMDB-style `poster_path`, so no other image address can be stored.
- The rules live in SQL, which Jest does not run. The Cypress tests cover them against the real database (NFR-TEST-003).
- Adding a history later means dropping the unique `group_id` rule and respecting TMDB's storage limit.

**Changed during Story_016 (2026-12-23):** `003_movie_nights.sql` holds what this story needs: nights, suggestions, `get_movie_night` and `suggest_film`. Votes and the other functions and columns follow in new numbered scripts with their own stories, so every script can be tried right after it is run. `suggest_film` takes the group's id, because every group has exactly one night. Pull to refresh is for the phone; in the browser the night is reloaded on focus and with the page itself.
