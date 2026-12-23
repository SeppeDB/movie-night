# Development Summary — movie-nights

## Story_015 — Find a film

- **Status:** implementation complete; M-27 to M-31 passed (reported by the developer, 2026-12-23).
- **Date:** 2026-12-23
- **ADRs followed:** ADR010 (film search), ADR012 §2 (screens), ADR008 (browser tests)

### What changed and why

| Area | Change | Reason |
| --- | --- | --- |
| Edge Function | `search-films`: checks the login, asks TMDB and returns only id, title, year, poster and synopsis | The TMDB token stays out of the app (C-10, NFR-SEC-004) |
| Search | `searchFilms` and `useFilmSearch`: waits 0.4 seconds after typing, needs 2 characters, ignores late answers to an earlier search | AC1 |
| Search screen | `group/[id]/suggest`, opened with "Find a film" on the group page | AC1, AC3, AC4 |
| Film in a list | `FilmRow` and `FilmPoster`, with a film icon when a poster is missing or can't be loaded. `ListRow` can now show a title on more than one line | AC2 |
| Source of the data | `FilmSourceNotice` on the Profile tab: TMDB's logo, its required sentence and a link to its website | AC6, C-11 |
| Input fields | The label is read by screen readers; the placeholder colour went from a contrast of 2.2 to 5.4 (5.1 on a bottom sheet) | AC7; for every form in the app |

### Choices during development

- A poster without an image shows a film icon; the title stands next to it. ADR010 §5 has the title in the placeholder itself, which would show it twice.
- Posters are TMDB's size `w185`, shown at 56 x 84 dp.
- The logo is TMDB's approved blue logo (`blue_long_2`), converted to PNG because React Native can't show SVG without an extra package.
- Only the first page of results (at most 20 films) is shown.
- Tapping a film does nothing yet; that is Story_016.

### Changed files

**New**
- `supabase/functions/search-films/index.ts`
- `app/(app)/group/[id]/suggest.tsx`
- `src/hooks/useFilmSearch.ts`, `src/services/filmService.ts`, `src/types/Film.ts`
- `src/components/FilmRow.tsx`, `FilmPoster.tsx`, `FilmSourceNotice.tsx`, `assets/tmdb-logo.png`
- Tests: `__tests__/functions/searchFilms.test.ts`, `__tests__/screens/suggest.test.tsx`, `src/theme.test.ts`, tests next to the hook, service and components, `cypress/e2e/films.cy.ts`

**Changed**
- `app/(app)/group/[id].tsx`, `app/(app)/(tabs)/profile.tsx`
- `src/components/ListRow.tsx`, `src/components/primitives/InputField.tsx` and its test, `src/theme.ts`
- `src/services/index.ts`, `src/types/index.ts`, `tsconfig.json`
- `README.md`, `.adf/project-context.md`

### Traceability

| Acceptance criterion | Covered by |
| --- | --- |
| 1 — Films while typing | `useFilmSearch.test.ts`, `suggest.test.tsx`, `films.cy.ts` |
| 2 — Missing poster or year | `FilmRow.test.tsx`, `searchFilms.test.ts` |
| 3 — Nothing found | `suggest.test.tsx`, `films.cy.ts` |
| 4 — Error with retry | `suggest.test.tsx`, `useFilmSearch.test.ts`, `searchFilms.test.ts` |
| 5 — Refused without login | `searchFilms.test.ts` (setting only), `films.cy.ts` (M-28 for the real function) |
| 6 — TMDB logo and notice | `FilmSourceNotice.test.tsx`, looked at in the browser |
| 7 — Label and contrast | `InputField.test.tsx`, `theme.test.ts`, M-29 |

### Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npm test` | Pass — 23 suites, 94 tests |
| `npm run e2e` with an imitated Supabase | Pass — 4 specs, 13 tests |
| Browser at 360 and 412 px | Results, a long title, missing posters, the error and the notice look right. Found and fixed: the logo was cropped |
| Token in the web build or repository | Not found; only the name `TMDB_TOKEN` in the function and its test |

The function at Supabase, with its login check and the real TMDB, is covered by M-27 and M-28.

### Manual verification

There is no SQL to run for this story.

| ID | Step | Expected |
| --- | --- | --- |
| M-27 | Save `TMDB_TOKEN`, deploy `search-films` (README, step 4) and search for a film, in the browser and on the phone | Real films with posters; the TMDB logo on Profile — **Passed** (reported by the developer, 2026-12-23) |
| M-28 | Run `npm run e2e` with the real test accounts | All 13 pass — **Passed** (reported by the developer, 2026-12-23) |
| M-29 | With TalkBack on, tap the fields on the login and search screens | The label is read out — **Passed** (reported by the developer, 2026-12-23) |

### Story_015 — Review resolutions

Source: `code-review.md` → Story_015: *pass-with-notes*, 0 blocking, 5 non-blocking.

| Finding | Resolution |
| --- | --- |
| R-32 first tap on "Try again" only closes the keyboard | **Fixed** in `Screen`, so for every scrolling page. Confirmed on the phone (M-31). |
| R-33 the test for "refused without login" sent no key | **Fixed:** it sends the public key, as an outsider could, and still expects a refusal. |
| R-34 more than 100 characters gives an error that can't be retried | **Fixed:** the field stops at 100 characters (`maxLength` on `InputField`). |
| R-35 `as` without a comment | **Fixed.** |
| R-36 outdated documents | **Fixed** in `README.md`, `project-context.md` and ADR010. |

Verification after resolutions: `npx tsc --noEmit` (app and Cypress) and `npm test` (23 suites, 95 tests) pass. With an imitated Supabase all 13 browser tests pass; `films.cy.ts` was run again after its last change, and the imitation confirmed that it received the public key.

| ID | Step | Expected |
| --- | --- | --- |
| M-30 | Run `npm run e2e` again with the real test accounts | All 13 pass — **Passed** (reported by the developer, 2026-12-23) |
| M-31 | On the phone: airplane mode on, search for a film, tap "Try again" once with the keyboard open | It searches again right away — **Passed** (reported by the developer, 2026-12-23) |

### Story_015 — Test resolutions

Source: `test-results.md`, defects D-6 to D-8 and a missing test.

| Finding | Resolution |
| --- | --- |
| D-6 blank page on an answer without films | **Fixed:** `searchFilms` checks that the answer has a list; otherwise the normal error with "Try again" is shown. |
| D-7 the TMDB link ignores the keyboard | **Fixed:** `FilmSourceNotice` uses Expo Router's `Link`, which is a real link in the browser. Checked with Tab and Enter: TMDB opens in a new tab and the app stays open. |
| D-8 60 key presses at the same instant give a React error | **Accepted** by the developer: nobody types that fast, and pasting works. |
| No test noticed a missing TMDB notice on Profile | **Added:** `__tests__/screens/profile.test.tsx`, and a check of the link in `films.cy.ts`. |

Verification: `npx tsc --noEmit` (app and Cypress) and `npm test` (24 suites, 99 tests) pass; `npm run e2e` with an imitated Supabase passes 14 of 14.

| ID | Step | Expected |
| --- | --- | --- |
| M-32 | On the phone: tap the TMDB notice on Profile | The TMDB website opens in the browser |
