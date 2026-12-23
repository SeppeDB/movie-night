# Code Review — movie-nights

- **Reviewer:** code-reviewer agent (ADF Core)
- **Inputs:** `development-summary.md`, `stories.md`, `analysis.md` (CAP-011), `.adf/project-context.md`, ADR008, ADR010, ADR012
- **Finding numbers** continue from `native-foundation/code-review.md` (last used: R-31).

---

## Story_015 — Find a film

Reviewed on 2026-12-23 against the uncommitted working tree (`git diff` and the new files).

**Files reviewed:** `supabase/functions/search-films/index.ts`, `src/hooks/useFilmSearch.ts`, `src/services/filmService.ts`, `src/types/Film.ts`, `src/components/FilmRow.tsx`, `FilmPoster.tsx`, `FilmSourceNotice.tsx`, `ListRow.tsx`, `src/components/primitives/InputField.tsx`, `src/theme.ts`, `app/(app)/group/[id]/suggest.tsx`, `app/(app)/group/[id].tsx`, `app/(app)/(tabs)/profile.tsx`, `assets/tmdb-logo.png`, `tsconfig.json`, all new and changed tests, `cypress/e2e/films.cy.ts`, `README.md` and the changed ADF documents; for context `Screen`, `PageContent`, `ErrorState`, `AppBar`, `api.ts`, the Cypress commands and the installed React Native `ScrollView`

**Positive signals**
- The TMDB token is only read from the secret inside the function. TMDB's own error text goes to the logs or is dropped, never to the app. The function sends the search text as an encoded parameter and checks its type and length.
- The search handles its timing well: one request per typing pause, a late answer never replaces a newer one, and nothing is updated after leaving the screen. All of this is tested.
- Missing year, poster and synopsis become `null` in one place, and a poster that fails to load also gets the placeholder.
- The new screen is built from existing components; `ListRow` and `InputField` changed without affecting other screens, apart from the intended label and placeholder colour.
- The contrast is guarded by a test that calculates it, for the page and the bottom sheet.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-32 | Non-blocking (fix recommended) | `app/(app)/group/[id]/suggest.tsx:27`, `src/components/primitives/Screen.tsx:20` | On Android, the first tap on "Try again" only closes the keyboard; a second tap is needed. The `ScrollView` uses React Native's default (`keyboardShouldPersistTaps="never"`), and on this screen the keyboard is normally still open when the answer arrives. Browser tests can't show this. Picking a film in Story_016 would have the same problem. Found by reading the code, not tried on a phone. | Set `keyboardShouldPersistTaps="handled"` on the `ScrollView` in `Screen`. Check on the phone: search in flight mode and tap "Try again" once with the keyboard open. |
| R-33 | Non-blocking (fix recommended) | `cypress/e2e/films.cy.ts:15-19` | The check for AC5 sends no key at all. Someone who is not logged in does have the public key, because it is in the web build. If the project's key is a JWT (the older anon key), a function without `withSupabase` would still refuse this test's request but accept one with the public key. So the test can pass while the login check is gone. The unit test only checks the setting. | Take the `apikey` header from the intercepted request and send it as `apikey` and as `Authorization: Bearer …`; still expect 401. |
| R-34 | Non-blocking | `src/hooks/useFilmSearch.ts:30`, `src/services/filmService.ts:12` | A search text of more than 100 characters (e.g. pasted text) is refused by the function with 400, but the app shows "Searching for films is not possible right now." with "Try again", which can never succeed. | Limit the field to 100 characters: an optional `maxLength` on `InputField`, used on the search screen. |
| R-35 | Non-blocking | `src/services/filmService.ts:13` | The new cast `data as { films: Film[] }` has no comment, while the project asks for one line on new casts. | Add one line, e.g. "`invoke` has no type for the answer; `search-films` returns this shape". |
| R-36 | Non-blocking | `.adf/project-context.md` ("Implemented today" and "Planned"), `README.md` (screens table and roadmap), `.adf/architecture/ADR010-*.md` (§5 and Consequences) | Not updated with the story. The project context and the README roadmap still list film search as planned, and the README's screens table lacks the search screen. ADR010 still says the placeholder contains the title and that the functions are excluded from Jest, while `searchFilms.test.ts` tests one. Agents and the teacher read these first. | Move film search to "Implemented today", tick it in the roadmap, add `/group/<id>/suggest` to the table, and add a short "Changed during Story_015" note to ADR010, as was done in ADR008. |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — Films while typing | Met: hook, screen and Cypress tests, M-27 |
| 2 — Missing poster or year | Met: function and `FilmRow` tests |
| 3 — Nothing found | Met: screen and Cypress tests |
| 4 — Error with retry | Met; on Android the retry probably needs a second tap (R-32) |
| 5 — Refused without login | Met in the code (`auth: 'user'`) and for a call without a key (M-28); not tested with only the public key (R-33) |
| 6 — TMDB logo and notice | Met: component test and M-27 |
| 7 — Label and contrast | Met: `InputField` and theme tests, M-29 |

**Checks run in this review:** `npx tsc --noEmit` pass; `npx tsc --noEmit -p cypress` pass; `npx jest` pass (23 suites, 94 tests). A search for token-like text (`eyJ…`) in the tracked files, the new source files and the existing `dist/` found nothing. Not run, because it contacts the real Supabase and TMDB: `npm run e2e`. M-27, M-28 and M-29 are taken from the developer's report. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 5 non-blocking)

**Next action:** preferably fix R-32 and R-33 before committing; R-34 to R-36 are small. Then run `npm run e2e` once more and check R-32 on the phone.
