# Development Summary — movie-nights

## Story_015 — Find a film

- **Status:** implementation complete; M-27 to M-32 passed (reported by the developer, 2026-12-23).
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
| M-32 | On the phone: tap the TMDB notice on Profile | The TMDB website opens in the browser — **Passed** (reported by the developer, 2026-12-23) |

---

## Story_016 — Suggest a film for the next night

- **Status:** implementation complete; M-33 to M-37 passed (reported by the developer, 2026-12-23).
- **Date:** 2026-12-23
- **ADRs followed:** ADR009 (data and rules), ADR012 §2 (screens), ADR008 (browser tests)
- **SQL to run:** `supabase/003_movie_nights.sql`, once, **before** this version of the app is used or pushed. It only adds things; existing groups and members stay as they are.

### What changed and why

| Area | Change | Reason |
| --- | --- | --- |
| Database | Tables `movie_nights` and `movie_suggestions`, a night for every existing and new group, `get_movie_night` and `suggest_film` | The rules hold for everyone, also when two people act at once (ADR009) |
| Access | The tables can't be reached directly; the functions check membership | AC5 |
| Loading | `useMovieNight` loads on focus, when the app comes back to the foreground and on pull to refresh | BR-NIGHT-002 |
| Group page | `MovieNightSection` above the members: the films with who suggested them, and "Suggest a film" | AC1, AC2 |
| Search screen | Tapping a film adds it and goes back to the group. A refusal shows why, and the member can pick another film | AC2, AC3, AC4 |
| Pull to refresh | `onRefresh` on `Screen` and `PageContent`; on the group page it also reloads the members | Deliverable |

### Choices during development

- A film that is already in the list is reported as such, also to someone who already has 3 films.
- The database shortens long texts and drops a poster address that isn't a file name at TMDB.
- Films stay in the list when someone leaves the group. After an account is deleted, "a former member" is shown.
- The script only holds what this story needs; see the note in ADR009.

### Changed files

**New**
- `supabase/003_movie_nights.sql`
- `src/types/MovieNight.ts`, `src/services/movieNightService.ts`, `src/hooks/useMovieNight.ts`, `src/components/MovieNightSection.tsx`, each of the last three with tests
- `cypress/e2e/suggest.cy.ts`

**Changed**
- `app/(app)/group/[id].tsx`, `app/(app)/group/[id]/suggest.tsx` and its test
- `src/components/FilmRow.tsx`, `PageContent.tsx` (with tests), `primitives/Screen.tsx`, `src/utils/format.ts` and its test
- `src/services/index.ts`, `src/types/index.ts`
- `cypress/support/commands.ts`, `cypress/e2e/films.cy.ts`
- `README.md`, `.adf/project-context.md`, ADR009

### Traceability

| Acceptance criterion | Covered by |
| --- | --- |
| 1 — Existing group has an empty night | SQL check, `MovieNightSection.test.tsx`, M-33 |
| 2 — Film appears, also for others | `suggest.cy.ts`, `suggest.test.tsx`, SQL check |
| 3 — Fourth film refused | `suggest.cy.ts`, `suggest.test.tsx`, SQL check |
| 4 — Duplicate refused | `suggest.cy.ts`, `suggest.test.tsx`, SQL check |
| 5 — Nothing for outsiders | `suggest.cy.ts`, SQL check |
| 6 — Gone with the group | SQL check |

### Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npm test` | Pass — 27 suites, 116 tests |
| All three SQL files on a temporary Postgres (PGlite), with the roles and default rights of Supabase imitated | Pass — 32 checks on the rules, access, odd input and deleting |
| All browser tests, with the project's SQL running on that Postgres | Pass — 5 specs, 18 tests |
| Browser at 360 px | Empty night, list, a long title, the refusal and scrolling look right |

**Not verified:** two members suggesting the same film at exactly the same moment. The temporary Postgres has one connection, so that can't be tried there. The function locks the night first, and the table itself refuses a film twice.

**Found during testing:** `startGroup` and joining now wait until the bottom sheet has slid away. It keeps the focus until then, and the test was fast enough to lose the text it typed.

### Manual verification

| ID | Step | Expected |
| --- | --- | --- |
| M-33 | Run `supabase/003_movie_nights.sql` in the SQL Editor and open an existing group | No errors; members unchanged; "No films yet." — **Passed** (reported by the developer, 2026-12-23) |
| M-34 | On the phone: suggest a film, try the same one again, and pull the group page down | It is in the list; the second time is refused with a readable message; the list reloads with a yellow spinner — **Passed** (reported by the developer, 2026-12-23) |
| M-35 | Run `npm run e2e` with the real test accounts | All 18 pass — **Passed** (reported by the developer, 2026-12-23) |

### Story_016 — Review resolutions

Source: `code-review.md` → Story_016: *pass-with-notes*, 0 blocking, 4 non-blocking. The SQL has not changed.

| Finding | Resolution |
| --- | --- |
| R-37 a slow answer pulls the member back to the group | **Fixed:** the app only goes to the group when the search screen is still open. The new browser test fails without the fix. After going back once, the new film can be missing from the list until the next refresh. |
| R-38 a failed refresh removes what was loaded | **Fixed:** the films and members stay, with one message above them. "Try again" is shown when nothing could be loaded. |
| R-39 technical error texts | **Fixed** with `src/services/errors.ts`, for the movie night and for loading a group. The other group and login actions follow with D-2 in Story_006/007. |
| R-40 no test for direct access to the tables | **Added** to `suggest.cy.ts`: a logged-in outsider gets 403 on both tables. |

New files: `src/services/errors.ts`, `__tests__/screens/group.test.tsx`.

Verification after resolutions: `npx tsc --noEmit` (app and Cypress) and `npm test` (28 suites, 121 tests) pass. All 19 browser tests pass with the project's SQL on a temporary Postgres; one check in the new test was corrected and `suggest.cy.ts` run again.

| ID | Step | Expected |
| --- | --- | --- |
| M-36 | Run `npm run e2e` again with the real test accounts | All 19 pass — **Passed** (reported by the developer, 2026-12-23) |
| M-37 | On the phone: open a group with films, turn on airplane mode and pull the page down; turn it off and pull again | The films and members stay, with "Something went wrong. Check your connection and try again."; the message disappears after the second time — **Passed** (reported by the developer, 2026-12-23) |

### Story_016 — Test resolutions

Source: `test-results.md`, defect D-9 and two missing tests.

| Finding | Resolution |
| --- | --- |
| D-9 an answer without films breaks the group page | **Fixed:** `getMovieNight` checks that the answer has a list of films; otherwise the general message is shown, with "Try again" when nothing was loaded yet. |
| No test for pull to refresh loading the night | **Added** to `__tests__/screens/group.test.tsx`. |
| No test for loading a group without a connection | **Added:** `src/services/groupService.test.ts`. |

Verification: `npx tsc --noEmit` and `npm test` (29 suites, 127 tests) pass, and all 19 browser tests pass with the project's SQL on a temporary Postgres. With the three spots broken on purpose, the new tests fail.

---

## Story_026 — Remove a suggested film

- **Status:** implementation complete; M-38 to M-42 passed (reported by the developer, 2026-12-24).
- **Date:** 2026-12-23
- **Order:** moved up to right after Story_016 (developer decision, 2026-12-23).

### What changed

| Part | Change |
| --- | --- |
| `supabase/004_remove_suggestion.sql` (new) | `remove_suggestion(target_suggestion)`: own films for members, any film for the owner, only until voting starts. Locks the night like `suggest_film`. Can be run again safely. |
| `movieNightService.ts` | `removeSuggestion` |
| `MovieNightSection.tsx` | A bin icon on the films this person may remove |
| `app/(app)/group/[id].tsx` | Confirmation dialog, toast, and reloading the list, also after a refusal |
| `ListRow.tsx` | A row without an action is plain content instead of a disabled button. Otherwise the bin icon would be announced as part of a disabled button. Applies to the member list too. |

### Acceptance criteria

| AC | Covered by |
| --- | --- |
| 1 — Own film disappears, another can be suggested | SQL check, `group.test.tsx`, `suggest.cy.ts` |
| 2 — No option for someone else's film, direct request refused | SQL check, `MovieNightSection.test.tsx`, `suggest.cy.ts` |
| 3 — Owner removes any film | SQL check, `MovieNightSection.test.tsx`, `suggest.cy.ts` |
| 4 — Refused once voting has started | SQL check, `MovieNightSection.test.tsx`. Not in the browser: voting can't be started before Story_017. |

### Choices

- A film of a deleted account can only be removed by the owner.
- Someone who left the group can't remove their films until they rejoin.
- A removed film can be suggested again, by anyone.

### Verification

- `npx tsc --noEmit` (app and Cypress) and `npm test` (29 suites, 136 tests) pass.
- 23 new SQL checks and the 32 of Story_016 pass on a temporary Postgres.
- All 21 browser tests pass with the project's SQL on that Postgres. Checked by eye at 360 px, also with a very long title; the bin icon is 48 × 48.
- Not checked: Android, TalkBack, and removing at the same instant as another change (the temporary Postgres has one connection; the lock covers it).

### Manual steps

| ID | Step | Expected |
| --- | --- | --- |
| M-38 | Run `supabase/004_remove_suggestion.sql` in the SQL Editor | No errors; the films are still there — **Passed** (reported by the developer, 2026-12-24) |
| M-39 | On the phone: remove a film with the bin icon and suggest another one. With TalkBack on, go over a film row | The film disappears; TalkBack reads the film, then "Remove …, button" — **Removing works** (reported by the developer, 2026-12-24); TalkBack moved to M-42 |
| M-40 | Run `npm run e2e` with the real test accounts, after M-38 | All 21 pass — **Passed** (reported by the developer, 2026-12-24) |

### Story_026 — Review resolutions

Source: `code-review.md` → Story_026: *pass-with-notes*, 0 blocking, 4 non-blocking. The SQL has not changed.

| Finding | Resolution |
| --- | --- |
| R-41 the message appears while the film is still in the list | **Fixed:** the list reloads first, then the dialog closes and the message appears. |
| R-42 Cancel closes the dialog while busy | **Fixed** for all dialogs on the group page: Cancel, the backdrop and Android back do nothing until the action is done. |
| R-43 extra TalkBack stops in rows without an action | **Fixed:** `ListRow` hides `leading` (initials, poster) from screen readers, and "you" is read together with the name. It looks the same. Confirmed with TalkBack on the phone (M-42). |
| R-44 documents behind | **Updated:** README, project context, and the planned push script no longer has a fixed number. |

Verification after resolutions: `npx tsc --noEmit` (app and Cypress) and `npm test` (29 suites, 138 tests) pass, and all 21 browser tests pass with the project's SQL on a temporary Postgres. The new test for R-41 and R-42 fails without either fix.

| ID | Step | Expected |
| --- | --- | --- |
| M-41 | Run `npm run e2e` again with the real test accounts | All 21 pass — **Passed** (reported by the developer, 2026-12-24) |
| M-42 | With TalkBack on, swipe through a film row and your own row in the member list | Film: title and who suggested it, then "Remove …, button". Member: one stop with the name and "you", without the initials — **Passed** (reported by the developer, 2026-12-24) |

### Story_026 — Test resolutions

Source: `test-results.md`, defects D-10 to D-12 and missing tests.

| Finding | Resolution |
| --- | --- |
| D-10 a new dialog is locked while the group reloads | **Fixed:** after a transfer or removing a member, the page no longer waits for the reload. |
| D-11 a former owner keeps the bins | **Fixed:** after a refused removal the whole page reloads, not only the films. |
| D-12 the dialog stays locked when the server never answers | **Moved to Story_006** (developer decision, 2026-12-24): a time limit affects every request in the app. Added to its deliverables. |
| Missing tests | **Added** to `group.test.tsx`: working again after a refusal, Cancel, the hint only for your own film, and leaving, deleting, transferring and removing a member. `ListRow.test.tsx` checks that a plain row is read as one item. |

Verification: `npx tsc --noEmit` and `npm test` (29 suites, 144 tests) pass, and all 21 browser tests pass with the project's SQL on a temporary Postgres. The unit tests noticed all nine mistakes made on purpose in these parts.

---

## Story_017 — Start the voting

- **Status:** implementation complete; M-43 and M-45 passed (reported by the developer, 2026-12-27). M-44 works in the browser; on the phone it is part of the later device test run.
- **Date:** 2026-12-27

### What changed

| Part | Change |
| --- | --- |
| `supabase/005_start_voting.sql` (new) | Column `voting_started_at` and `start_voting(target_night)`: only the owner, at least 2 films, once per night. Locks the night like `suggest_film` and `remove_suggestion`. Can be run again safely. |
| `movieNightService.ts` | `startVoting` |
| `MovieNightSection.tsx` | "Start voting" for the owner from 2 films, before that how many are needed; "Voting has started." for everyone |
| `app/(app)/group/[id].tsx` | Confirmation dialog, toast, and reloading the page, also after a refusal |
| `cypress/support/groupPage.ts` (new) | Steps shared by `suggest.cy.ts` and the new `voting.cy.ts` |

### Acceptance criteria

| AC | Covered by |
| --- | --- |
| 1 — Owner starts and confirms, others see it | SQL check, `group.test.tsx`, `voting.cy.ts` |
| 2 — Fewer than 2 films | SQL check, `MovieNightSection.test.tsx`, `voting.cy.ts` |
| 3 — No button for members, direct request refused | SQL check, `MovieNightSection.test.tsx`, `voting.cy.ts` |
| 4 — No films once voting has started | SQL check, `MovieNightSection.test.tsx`, `voting.cy.ts` |
| 5 — Starts only once | SQL check, `group.test.tsx`, `voting.cy.ts` |

### Choices

- With too few films the owner sees a line of text instead of a disabled button.
- Members do not see that line, because they can't start the voting.
- Only the number of films counts: one person may have suggested both, and a group with one member can start too.

### Known limits

- **There is no way out of the voting yet.** Voting, the result and a new night follow in Story_018 to Story_021. Until then a group stays in this phase, so only try it in a group made for testing, and preferably push to the website after those stories.
- The notification follows in Story_023.

### Verification

- `npx tsc --noEmit` (app and Cypress) and `npm test` (29 suites, 159 tests) pass.
- 21 new SQL checks and the earlier 32 + 23 pass on a temporary Postgres.
- All 26 browser tests pass with the project's SQL on that Postgres. Checked by eye at 360 px. Afterwards only the dialog's text was reworded.
- The unit tests noticed all eight mistakes made on purpose in the new code.
- Not checked: Android, TalkBack, and starting at the same instant as another change (the temporary Postgres has one connection; the lock covers it).

### Manual steps

| ID | Step | Expected |
| --- | --- | --- |
| M-43 | Run `supabase/005_start_voting.sql` in the SQL Editor | No errors; existing groups and films are unchanged — **Passed** (reported by the developer, 2026-12-27) |
| M-44 | On the phone: make a new group for testing, add 2 films and start the voting; open that group as another member | "Voting has started." for both, without buttons to suggest or remove — **Works in the browser** (reported by the developer, 2026-12-27); the phone follows in the device test run |
| M-45 | Run `npm run e2e` with the real test accounts, after M-43 | All 26 pass — **Passed** (reported by the developer, 2026-12-27) |

### Story_017 — Review resolutions

Source: `code-review.md` → Story_017: *pass-with-notes*, 0 blocking, 2 non-blocking. The app code and the SQL have not changed.

| Finding | Resolution |
| --- | --- |
| R-45 documents behind | **Updated:** README and project context. |
| R-46 no test for the order of reloading and the message | **Added** to `group.test.tsx`; it fails when the order is wrong. |

Verification after resolutions: `npx tsc --noEmit` and `npm test` (29 suites, 160 tests) pass.

### Story_017 — Test resolutions

Source: `test-results.md` → Story_017: *pass*, no defects, two small tests missing.

| Finding | Resolution |
| --- | --- |
| The dialog's warning was not checked | **Added** to `group.test.tsx`. |
| AC4 in the browser stopped at the refusal | **Added** to `voting.cy.ts`: a member with an outdated page suggests a film, is refused, goes back and sees the voting. |

Verification: `npx tsc --noEmit` (app and Cypress) and `npm test` (29 suites, 160 tests) pass, and `voting.cy.ts` passes (6 tests) with the project's SQL on a temporary Postgres. `npm run e2e` now has 27 tests.

---

## Story_018 — Vote yes or no on each film

- **Status:** implementation complete; M-46 to M-48, M-50 and M-52 passed (reported by the developer, 2026-12-28). M-49 and M-51 are part of the later device test run.
- **Date:** 2026-12-27

### What changed

| Part | Change |
| --- | --- |
| `supabase/006_votes.sql` (new) | Table `movie_votes` without any direct access; `cast_vote(target_suggestion, wants_to_watch)`: members only, while voting is open, one vote per film, with the same lock as the other functions. `get_movie_night` also returns your own votes, the number of members and how many are done. Can be run again safely. |
| `app/(app)/group/[id]/vote.tsx` (new) | Voting screen: one film at a time, then "You're done." |
| `useVoting.ts` (new) | Which film is next, saving one vote at a time, reloading after the last or a refused vote |
| `VotingCard.tsx`, `VoteButtons.tsx` (new) | The film, and the yes and no buttons |
| `MovieNightSection.tsx` | During the voting: whether you still have to vote, how many members are done, and the "Vote" button |
| `FilmPoster.tsx`, `filmService.ts` | A large size for the voting screen |

### Acceptance criteria

| AC | Covered by |
| --- | --- |
| 1 — Vote saved, next film appears | SQL check, `vote.test.tsx`, `voting.cy.ts` |
| 2 — Continue with the remaining films | `vote.test.tsx`, `voting.cy.ts` |
| 3 — Done, and how many members have finished | SQL check, `vote.test.tsx`, `MovieNightSection.test.tsx`, `voting.cy.ts` |
| 4 — A vote that isn't saved keeps the film | `vote.test.tsx`, `voting.cy.ts` |
| 5 — No access to the votes of others | SQL check, `voting.cy.ts` |
| 6 — Screen reader | `vote.test.tsx`; TalkBack itself is M-49 |

### Choices

- A vote can't be changed. Undoing the last one is Story_027.
- If a vote was saved but its answer got lost, the next film appears without an error (R-47).
- Taps in the first half second after saving are ignored, so a double tap can't vote on two films (R-48).
- The other members only see how many are done, not who.

### Known limits

- When everyone is done, the voting stays open: ending it with a winner is Story_019.

### Verification

- `npx tsc --noEmit` (app and Cypress) and `npm test` (30 suites, 177 tests) pass.
- 28 new SQL checks and the earlier 21 + 32 + 23 pass on a temporary Postgres.
- The 30 browser tests pass with the project's SQL on that Postgres; one new test was corrected and `voting.cy.ts` run again. Checked by eye at 360 px, also with a very long title and description.
- The unit tests noticed all 13 mistakes made on purpose in the new code.
- Not checked: Android, TalkBack, a real large poster, and votes at the same instant (the temporary Postgres has one connection; the lock covers it).

### Manual steps

| ID | Step | Expected |
| --- | --- | --- |
| M-46 | Run `supabase/006_votes.sql` in the SQL Editor | No errors; existing groups and films are unchanged — **Passed** (reported by the developer, 2026-12-28) |
| M-47 | In the browser: vote on part of the films, go back, continue and finish | Only the films that are left return; at the end "You're done." with how many members have finished — **Passed** (reported by the developer, 2026-12-28) |
| M-48 | Run `npm run e2e` with the real test accounts, after M-46 | All 30 pass — **Passed** (reported by the developer, 2026-12-28) |
| M-49 | Device test run: vote on a film with a poster and a long description; again with TalkBack on | The text scrolls and the buttons stay above the navigation bar; TalkBack reads the film as one item, and the next film by itself after voting. After the last film it reads "You're done." by itself |
| M-50 | Run `npm run e2e` again with the real test accounts, after the review fixes | All 30 pass — **Passed** (reported by the developer, 2026-12-28) |
| M-51 | Device test run: turn off the connection, vote, turn it on and vote again; switch to another app and back while saving | The film stays with a message, then the next film; every film gets one vote |
| M-52 | Run `npm run e2e` again with the real test accounts, after the test fixes | All 31 pass — **Passed** (reported by the developer, 2026-12-28) |

### Story_018 — Review resolutions

Source: `code-review.md` → Story_018: *pass-with-notes*, 0 blocking, 5 non-blocking. The SQL has not changed.

| Finding | Resolution |
| --- | --- |
| R-47 error although the vote was saved | **Fixed:** after an error the night is loaded again; when this vote turns out to be saved, the next film appears without a message. For this, `reload` of `useMovieNight` returns the loaded night. |
| R-48 a double tap votes on two films | **Fixed:** `useVoting` ignores taps in the first half second after saving. |
| R-49 the end isn't read out | **Fixed:** "You're done." is a polite live region. TalkBack itself is part of M-49. |
| R-50 the keyboard focus is lost after every vote | **Accepted** as a known limit (DEC-030, 2026-12-29); before that moved to Story_029. |
| R-51 no test that every film starts fresh | **Added** to `vote.test.tsx`. |

Verification after resolutions: `npx tsc --noEmit` (app and Cypress) and `npm test` (30 suites, 181 tests) pass. All 30 browser tests pass with the project's SQL on a temporary Postgres. The unit tests noticed all 10 mistakes made on purpose.

### Story_018 — Test resolutions

Source: `test-results.md` → Story_018: *pass with notes*, 2 low defects. The SQL has not changed.

| Finding | Resolution |
| --- | --- |
| D-13 the browser test for a lost answer didn't lose it | **Fixed:** the page now gets a 500 after the vote is saved, and the test checks that. |
| D-14 an old error stays over the next film | **Fixed:** the message disappears when a vote is saved. An ignored tap doesn't remove it, so `vote` now tells whether it saved. |
| No test for a failed vote on film 2 after the same vote on film 1 | **Added** to `vote.test.tsx`. |
| No test that a second try that works shows no message | **Added** to `vote.test.tsx`. |
| No browser test for voting before the start | **Added** to `voting.cy.ts`. |

Verification: `npx tsc --noEmit` (app and Cypress) and `npm test` (30 suites, 182 tests) pass. All 31 browser tests pass with the project's SQL on a temporary Postgres. The unit tests noticed all 6 mistakes made on purpose.

---

## Story_019 — See which film won

- **Status:** implementation complete; M-53 to M-55, M-57 and M-59 passed (reported by the developer, 2026-12-28). M-56 and M-58 are part of the later device test run.
- **Date:** 2026-12-28

### What changed

| Part | Change |
| --- | --- |
| `supabase/007_winner.sql` (new) | The last missing vote ends the voting in the same transaction: it stores the yes votes per film and the winner. `get_movie_night` also returns the winner and the yes votes, both only after the end, with the films ranked. Votings that were already complete are ended by the script itself. Can be run again safely. |
| `WinnerCard.tsx` (new) | The winner with poster and yes votes, a line after a tie, or that there is no winner |
| `MovieNightSection.tsx`, `FilmRow.tsx` | The group page shows the winner and the other films with their yes votes |
| `group/[id]/vote.tsx` | Shows the winner after the last missing vote, or when a vote came too late |

### Acceptance criteria

| AC | Covered by |
| --- | --- |
| 1 — The last missing vote ends it and shows the winner | SQL check, `vote.test.tsx`, `voting.cy.ts` |
| 2 — Same winner and yes votes for everyone, not who voted what | SQL check, `MovieNightSection.test.tsx`, `voting.cy.ts` |
| 3 — A tie is picked at random, once | SQL check (60 ties), `WinnerCard.test.tsx` |
| 4 — No winner without a yes | SQL check, `WinnerCard.test.tsx`, `MovieNightSection.test.tsx` |
| 5 — A vote after the end is refused and shows the result | SQL check, `vote.test.tsx`, `voting.cy.ts` |

### Choices

- After a tie, the page says that the film was picked at random.
- The ranking is made in the database, so the app only shows the films in the order they arrive.
- Only the votes of current members count (BR-VOTE-005). Ending the voting when the last member still to vote leaves is Story_028.
- The voting screen shows the winner; the full ranking is on the group page.

### Known limits

- There is no way to start a new night yet: Story_021.
- Members who were done earlier see the winner when they open the group or return to the app; there are no live updates (OQ-012).
- Running `006_votes.sql` again undoes the automatic end, and finished nights then show no winner. Running `007_winner.sql` after it repairs both.

### Verification

- `npx tsc --noEmit` (app and Cypress) and `npm test` (31 suites, 196 tests) pass.
- 24 new SQL checks and the earlier 104 pass on a temporary Postgres.
- All 32 browser tests pass with the project's SQL on that Postgres. Checked by eye at 360 px: a tie with a very long title, no winner, and the last vote.
- The unit tests noticed all 12 mistakes made on purpose.
- Not checked: Android, TalkBack, a real poster, and two last votes at the same instant (the temporary Postgres has one connection; the lock covers it).

### Manual steps

| ID | Step | Expected |
| --- | --- | --- |
| M-53 | Run `supabase/007_winner.sql` in the SQL Editor | No errors; a group where everyone had already voted now has a winner — **Passed** (reported by the developer, 2026-12-28) |
| M-54 | In the browser: give the last missing vote in a group, then open that group with the other account | The winner appears after the last vote; both accounts see the same winner and yes votes — **Passed** (reported by the developer, 2026-12-28) |
| M-55 | Run `npm run e2e` with the real test accounts, after M-53 | All 32 pass — **Passed** (reported by the developer, 2026-12-28) |
| M-56 | Device test run: give the last missing vote with TalkBack on, then open the group | The winner is read out by itself, and it isn't annoying that the group page may read it on every visit; the poster fits and everything can be reached by scrolling |
| M-57 | Run `npm run e2e` again with the real test accounts, after the review fixes | All 34 pass — **Passed** (reported by the developer, 2026-12-28) |
| M-58 | Device test run: finish voting so "You're done." shows, switch to another app, let another account give the last vote, then return | The winner appears by itself |
| M-59 | Run `npm run e2e` again with the real test accounts, after the test additions | All 34 pass — **Passed** (reported by the developer, 2026-12-28) |

### Story_019 — Review resolutions

Source: `code-review.md` → Story_019: *pass-with-notes*, 0 blocking, 4 non-blocking. What the SQL does has not changed; only a comment in `006_votes.sql`.

| Finding | Resolution |
| --- | --- |
| R-52 `006_votes.sql` says that running it again is safe | **Fixed:** the script says to run `007_winner.sql` after it, and the known limit above is complete. |
| R-53 no project test for a tie or no winner on the real SQL | **Added** two tests to `voting.cy.ts`; the winner of a tie stays the same after a refresh. |
| R-54 no test notices a missing poster | **Added** to `WinnerCard.test.tsx`. |
| R-55 two outdated texts | **Updated:** the comment in `useVoting.ts` and the README roadmap. |

Verification after resolutions: `npx tsc --noEmit` (app and Cypress) and `npm test` (31 suites, 197 tests) pass. All 34 browser tests pass with the project's SQL on a temporary Postgres. The unit tests noticed all 4 mistakes made on purpose with the poster.

### Story_019 — Test resolutions

Source: `test-results.md` → Story_019: *pass*, no defects, three small checks missing. The app code and the SQL have not changed.

| Finding | Resolution |
| --- | --- |
| Nothing checked that yes votes stay hidden during the voting | **Added** to `voting.cy.ts`. |
| Nothing checked that the database puts the winner first | **Added** to `voting.cy.ts`. |
| Sorting the other films by title went unnoticed | **Changed** the films in `MovieNightSection.test.tsx`; the test now fails when they are sorted by title. |

Verification: `npx tsc --noEmit` (app and Cypress) and `npm test` (31 suites, 197 tests) pass, and `voting.cy.ts` passes (13 tests) with the project's SQL on a temporary Postgres.

---

## Story_020 — End the voting early

- **Status:** implementation complete; M-60 to M-62 and M-64 passed (reported by the developer, 2026-12-28). M-63 is for the device test run.
- **Date:** 2026-12-28

### What changed

| Part | Change |
| --- | --- |
| `supabase/008_end_voting.sql` (new) | `end_voting(target_night)`: owner only, while voting is open, with the same lock as `cast_vote`. It uses the existing `finish_night` for the result. Can be run again safely. |
| `MovieNightSection.tsx` | "End voting" button for the owner during the voting |
| `group/[id].tsx` | Dialog that says how many members haven't finished; then the winner and a short message |
| `movieNightService.ts`, `format.ts` | `endVoting` and the text for the dialog |

### Acceptance criteria

| AC | Covered by |
| --- | --- |
| 1 — The owner ends it, the votes so far decide | SQL check, `group.test.tsx`, `voting.cy.ts` |
| 2 — Nobody voted: no winner | SQL check; the page for it is tested in Story_019 |
| 3 — Not offered to members, direct request refused | SQL check, `MovieNightSection.test.tsx`, `voting.cy.ts` |

### Choices

- Opening the dialog loads the night again, so the number of members is up to date.
- The confirm button is red, because the others can't vote anymore after it.

### Verification

- `npx tsc --noEmit` (app and Cypress) and `npm test` (31 suites, 206 tests) pass.
- 16 new SQL checks and the earlier 128 pass on a temporary Postgres.
- All 36 browser tests pass with the project's SQL on that Postgres. Button and dialog checked by eye at 360 px.
- The unit tests noticed 9 of 10 mistakes made on purpose; the test for the tenth was corrected and now notices it.
- Not checked: Android, and the last vote at the same instant as the end (the temporary Postgres has one connection; the lock covers it).

### Manual steps

| ID | Step | Expected |
| --- | --- | --- |
| M-60 | Run `supabase/008_end_voting.sql` in the SQL Editor | No errors; nothing changes in existing groups — **Passed** (reported by the developer, 2026-12-28) |
| M-61 | In the browser: as the owner, end a voting that isn't finished; open the group with the other account during the voting too | The dialog says how many members haven't finished, then the winner appears; the other account has no "End voting" button — **Passed** (reported by the developer, 2026-12-28) |
| M-62 | Run `npm run e2e` with the real test accounts, after M-60 | All 36 pass — **Passed** (reported by the developer, 2026-12-28) |

### Story_020 — Review resolutions

Source: `code-review.md` → Story_020: *pass-with-notes*, no blocking findings. The SQL has not changed.

| Finding | Resolution |
| --- | --- |
| R-56 | **Fixed**: the dialog closes when the reloaded night is no longer in the voting phase. It stays open when the reload fails. Two tests added. |
| R-57 | **Test added** for a voting where everyone has finished: the dialog leaves out the number. The red button has no test: a wrong colour is easy to see. |

Verification: `npx tsc --noEmit` and `npm test` (31 suites, 209 tests) pass. Three mistakes made on purpose in these parts were all noticed. The browser tests passed after these fixes (M-62, reported by the developer).

### Story_020 — Test resolutions

Source: `test-results.md` → Story_020: *pass*, no defects, two small tests missing. The app code and the SQL have not changed.

| Finding | Resolution |
| --- | --- |
| Nothing checked that ending a voting twice is refused | **Added** to `voting.cy.ts`. |
| Nothing checked that a late answer leaves another dialog open | **Added** to `group.test.tsx`; it fails when the late answer closes every dialog. |

Verification: `npx tsc --noEmit` (app and Cypress) and `npm test` (31 suites, 210 tests) pass, and `voting.cy.ts` passes (15 tests) with the project's SQL on a temporary Postgres.

| ID | Step | Expected |
| --- | --- | --- |
| M-63 | Device test run: as the owner, end a voting early with TalkBack on | The dialog and the winner are read aloud |
| M-64 | Run `npm run e2e` again with the real test accounts, after the test additions | All 36 pass — **Passed** (reported by the developer, 2026-12-28) |

---

## Story_021 — Start a new night

- **Status:** implementation complete; M-65 to M-67 and M-69 passed (reported by the developer, 2026-12-28). M-68 is for the device test run.
- **Date:** 2026-12-28

### What changed

| Part | Change |
| --- | --- |
| `supabase/009_new_night.sql` (new) | `start_new_night(target_night)`: owner only, on a finished night. Deletes the night with its films and votes and creates an empty one. Can be run again safely. |
| `MovieNightSection.tsx` | "New night" button for the owner below the winner, or below "No winner." |
| `group/[id].tsx` | Dialog first; then the empty night and a short message. After a refusal the page loads again. |
| `movieNightService.ts` | `startNewNight` |

### Acceptance criteria

| AC | Covered by |
| --- | --- |
| 1 — An empty night, with or without a winner | SQL check, `MovieNightSection.test.tsx`, `group.test.tsx`, `voting.cy.ts` (with a winner) |
| 2 — Old result gone, 3 films each again | SQL check, `voting.cy.ts` (old result gone, one new film) |
| 3 — Not offered to members, direct request refused | SQL check, `MovieNightSection.test.tsx`, `voting.cy.ts` |
| 4 — Twice makes one night, new films are kept | SQL check, `group.test.tsx`, `voting.cy.ts` |

### Choices

- There is a dialog, because the result disappears for everyone and can't be brought back.
- A second request gets "A new night has already started.", because the old night no longer exists then.
- The function locks the group before the night. Deleting a group uses that order too, so the two can't wait for each other.

### Verification

- `npx tsc --noEmit` (app and Cypress) and `npm test` (31 suites, 217 tests) pass.
- 20 new SQL checks and the earlier 144 pass on a temporary Postgres.
- All 38 browser tests pass with the project's SQL on that Postgres. Button, dialog and new night checked by eye at 360 px.
- The unit tests noticed all 7 mistakes made on purpose.
- Not checked: Android, and actions at the same instant on several connections (for the tester).

### Manual steps

| ID | Step | Expected |
| --- | --- | --- |
| M-65 | Run `supabase/009_new_night.sql` in the SQL Editor | No errors; nothing changes in existing groups — **Passed** (reported by the developer, 2026-12-28) |
| M-66 | In the browser: in a group with a winner, tap "New night" as the owner, then suggest a film; open the group with the other account before and after | The night is empty and open for films; the other account has no "New night" button and sees the new film afterwards — **Passed** (reported by the developer, 2026-12-28) |
| M-67 | Run `npm run e2e` with the real test accounts, after M-65 | All 38 pass — **Passed** after the review fixes (reported by the developer, 2026-12-28) |

### Story_021 — Review resolutions

Source: `code-review.md` → Story_021: *pass-with-notes*, no blocking findings. The SQL has not changed.

| Finding | Resolution |
| --- | --- |
| R-58 | **Fixed** for all four dialogs about the night (remove film, start voting, end voting, new night): they close when the page shows a newer night or another phase. This replaces the separate solution of R-56. Six tests added. |
| R-59 | **Test added** to `voting.cy.ts`: a new night is refused while the voting is open. |

Verification: `npx tsc --noEmit` (app and Cypress) and `npm test` (31 suites, 223 tests) pass. All 38 browser tests pass with the project's SQL on a temporary Postgres. Eight mistakes made on purpose in the new part were all noticed.

### Story_021 — Test resolutions

Source: `test-results.md` → Story_021: *pass*, no defects. The app code and the SQL have not changed; all three changes are in `voting.cy.ts`.

| Finding | Resolution |
| --- | --- |
| Nothing checked that a new night is refused while suggesting | **Added**. |
| Nothing checked that other groups keep their result | **Added**. |
| The tie test of Story_019 could fail without a mistake in the app, when a poster can't load | **Fixed**: it compares only the title of the winner. |

Verification: `npx tsc --noEmit -p cypress` passes, and `voting.cy.ts` passes (17 tests) with the project's SQL on a temporary Postgres.

| ID | Step | Expected |
| --- | --- | --- |
| M-68 | Device test run: as the owner, start a new night with TalkBack on | The dialog and the message are read aloud, and the empty night can be used |
| M-69 | Run `npm run e2e` again with the real test accounts, after the test changes | All 38 pass — **Passed** (reported by the developer, 2026-12-28) |

---

## Story_022 — Vote by swiping

- **Status:** implementation complete, D-15 to D-17 fixed; M-70, M-71, M-73 and M-74 passed (reported by the developer, 2026-12-28). M-72 is for the device test run.
- **Date:** 2026-12-28

### What changed

| Part | Change |
| --- | --- |
| `SwipeCard.tsx` (new) | Makes the film swipeable with React Native's `PanResponder` and `Animated` (ADR012 §1); no new package |
| `group/[id]/vote.tsx` | The film is inside a `SwipeCard`. A swipe and a button call the same function |

### Acceptance criteria

| AC | Covered by |
| --- | --- |
| 1 — A long swipe votes, the next film appears | `SwipeCard.test.tsx`, `vote.test.tsx`, `voting.cy.ts` |
| 2 — A short swipe comes back | `SwipeCard.test.tsx`, `voting.cy.ts` |
| 3 — Icon and colour while dragging | `SwipeCard.test.tsx`, checked by eye |
| 4 — A long synopsis still scrolls | `SwipeCard.test.tsx` (vertical and slanted movements); on the phone in M-72 |
| 5 — Comes back with a message when not saved | `SwipeCard.test.tsx`, `vote.test.tsx` |
| 6 — The buttons work as before | The existing tests of Story_018, unchanged |

### Choices

- A vote counts from 30% of the screen width, with a maximum of 120 px. The icon is fully visible from exactly that point.
- Only the distance counts, not the speed, so a short quick swipe never votes by accident. A vote can't be changed.
- The vote is saved as soon as you let go, during the animation.
- When the film is replaced during a swipe, letting go does nothing: the swipe was meant for the previous film.
- Text on the voting screen can't be selected with the mouse, because selecting stops the swipe.

### Verification

- `npx tsc --noEmit` (app and Cypress) and `npm test` (32 suites, 236 tests) pass.
- All 39 browser tests pass with the project's SQL on a temporary Postgres.
- The unit tests noticed all 11 mistakes made on purpose.
- Tried with the mouse at 360 px: both sides, back to the middle, a short and a long swipe.
- Not checked: a finger, so also Android's back gesture, scrolling by touch and how smooth it is (M-72); and whether Chrome on Android now stays on the page.

### Manual steps

| ID | Step | Expected |
| --- | --- | --- |
| M-70 | In the browser: drag a film a little and let go, then far to the right, and the next one far to the left | The first comes back without a vote; then yes and no are saved. The buttons still work — **Passed** (reported by the developer, 2026-12-28) |
| M-71 | Run `npm run e2e` with the real test accounts | All 39 pass — **Passed** after the review fixes (reported by the developer, 2026-12-28) |
| M-72 | Device test run: swipe on the phone, also from the edge of the screen; scroll a long synopsis; also in Chrome | Swiping is smooth. The edge gives Android's back gesture without a vote. Scrolling never votes |

### Story_022 — Review resolutions

Source: `code-review.md` → Story_022: *pass-with-notes*, no blocking findings.

| Finding | Resolution |
| --- | --- |
| R-60 | **Fixed**: the card remembers which film was on screen when the finger went down, and ignores the swipe when that is another film by then. Test added, also with a second finger. |
| R-61 | **Fixed**: the pause of 500 ms after a new film is only for the buttons now. After R-60, a swipe can't be left over from the previous film. |
| R-62 | **Fixed**: the card flies 1.25 times the screen width, so no corner stays in view. |
| R-63 | **Test added** for a screen of 360 px (107 px comes back, 108 px votes), and the comment corrected. |

Verification: `npx tsc --noEmit` (app and Cypress) and `npm test` (32 suites, 238 tests) pass. All 39 browser tests pass with the project's SQL on a temporary Postgres; the swipes in them no longer wait for the pause. Eleven mistakes made on purpose in the changed parts were noticed; one of them only after the test with the second finger was added.

### Story_022 — Test resolutions

Source: `test-results.md` → Story_022: *fail*, D-15 to D-17.

| Finding | Resolution |
| --- | --- |
| D-15, D-16 | **Fixed**: `touch-action: pan-y` on the card, so the browser only scrolls up and down there and leaves sideways movements to the card. The rule in `+html.tsx` had no effect and is removed. |
| D-17 | **Fixed**: a gesture with two fingers, or on a zoomed page, never votes. When a second finger touches during a swipe, the card comes back. |
| Missing tests | **Added** in `SwipeCard.test.tsx`: two fingers, zoom, the browser rule, going down with a finger, and the icons for screen readers. |

- Choice: zooming with two fingers no longer works on the film card in the browser. It still works next to the card.
- `touchAction` needs an `as ViewStyle`, because React Native's types don't know it. The rule stays with the card that needs it.

Verification:

- `npx tsc --noEmit` (app and Cypress) and `npm test` (32 suites, 245 tests) pass. All 39 browser tests pass with the project's SQL on a temporary Postgres.
- The tester's touch checks for D-15 to D-17 were repeated on a new build, in the same way (Edge with emulated touch, with a page to go back to): no wrong votes, every long swipe was saved and the voting screen stayed. Also checked: a zoomed page, three swipes in a row, and scrolling followed by a swipe.
- Ten mistakes made on purpose in the changed parts were all noticed.
- No automated test uses real touch in a browser: the Cypress swipes are mouse events, so they can't notice D-15 or D-16.
- A real finger, in Chrome on Android and in the Android app: M-73.

| ID | Step | Expected |
| --- | --- | --- |
| M-73 | On the phone, in the app and in Chrome: open the voting from the group page. Swipe a film far to the right, then move the next one a little to the right and let go. Then move two fingers on a film | The voting screen stays, and only the first film gets a vote — **Passed** (reported by the developer, 2026-12-28) |
| M-74 | Run `npm run e2e` with the real test accounts | All 39 pass — **Passed** (reported by the developer, 2026-12-28) |

## Story_023 — Get a notification when voting starts

- **Status:** implementation complete, R-64 to R-67 fixed; M-75 to M-82 and M-84 passed (reported by the developer, 2026-12-29). M-83 passed with the Android build of Story_024: the loop of R-64 is gone on a real phone.
- **Date:** 2026-12-29

### What changed

| Part | Change |
| --- | --- |
| `supabase/010_notifications.sql` (new) | Switches on `pg_net`; table `push_devices`; `register_push_device`; `start_voting` now also asks Expo to notify the other members (ADR011 §1, §2) |
| `pushService.ts` (new) | Asks for permission, registers the phone, and shows notifications while the app is open. Android only |
| `pushService.web.ts` (new) | The same functions for the browser, which do nothing |
| `NotificationPrompt.tsx` (new) | The explanation before Android's own question, once per phone |
| `usePushRegistration.ts` (new) | Registers the phone when the app starts, after logging in, and when its address changes |
| `(app)/_layout.tsx`, `group/[id].tsx` | Use the hook and the prompt |
| `app.json`, `assets/notification-icon.png` | Settings, icon and colour of the notification |
| `.gitignore` | Keeps the Firebase service account key out of the repository (AC7) |
| `package.json` | New package `expo-notifications` (ADR011, approved by the developer) |

### Acceptance criteria

| AC | Covered by |
| --- | --- |
| 1 — Notification with the group's name, also when closed | Database checks (message and receivers); on the phone in M-81 |
| 2 — Not for the owner | Database checks |
| 3 — After a refusal the app works and doesn't ask again | `pushService.test.ts`, `NotificationPrompt.test.tsx`; M-82 |
| 4 — The voting starts even if sending fails | Database checks: `pg_net` missing, and sending fails |
| 5 — Nothing in the browser or Expo Go | `pushService.test.ts`, the existing browser tests; the web build doesn't contain the library |
| 6 — README steps | README, "Native feature: notifications"; tried in M-81 |
| 7 — No secret key in the repository or app | `.gitignore`; the project folder and the contents of the APK were searched: not found |

### Choices

- "Not now" counts as an answer: the app doesn't ask again. The user can still allow notifications in Android's settings.
- On Android 12 and older, notifications are allowed by default, so the app doesn't ask.
- The explanation waits until the group is on screen, so it doesn't appear above an error.
- An address must look like an Expo address, because one wrong address makes Expo refuse the messages to the whole group.
- When registering fails, the user sees nothing. The app tries again when the user returns to it, and at the next start.
- Until Story_025 is done, a phone still gets notifications after logging out.

### Verification

- `npx tsc --noEmit` and `npm test` (35 suites, 269 tests) pass. The web and Android bundles build.
- All 39 browser tests pass with the project's SQL on a temporary Postgres, with an imitation of `pg_net`.
- 36 checks of `010_notifications.sql`, and all earlier database checks, pass.
- 18 of 19 mistakes made on purpose were noticed. The other one showed an unnecessary check, which is removed.
- The release APK builds, with the Firebase settings in it. One message from the database reached the phone (M-80).
- On the phone: the notification when the voting really starts (M-81), and refusing (M-82).
- Not checked: airplane mode and then online again, TalkBack on the explanation, and `npm run e2e` with the real Supabase.

### Manual steps

| ID | Step | Expected |
| --- | --- | --- |
| M-75 | Run `supabase/010_notifications.sql` in the SQL Editor | No errors — **Passed** (reported by the developer, 2026-12-29) |
| M-76 | Make an Expo account and project, and put the project id in `app.json` | The id is in `extra.eas.projectId` — **Passed** (2026-12-29) |
| M-77 | Make a Firebase project with the Android app `be.ucll.movienight`, and put `google-services.json` in the project | The build finds the file — file checked and in `app.json` (2026-12-29); the build follows in M-79 |
| M-78 | Make a service account key in Firebase and upload it to Expo | Expo shows the key; it isn't in the project folder — **Passed** (reported by the developer, 2026-12-29). Expo also asked for a keystore; the standard debug keystore of the local build was used |
| M-79 | Build and install the Android app, open a group and turn on notifications | The phone is in `push_devices` — **Passed** (reported by the developer, 2026-12-29) |
| M-80 | Trial (R-13): send one message from the database to the phone | It arrives — **Passed** (reported by the developer, 2026-12-29). Expo first answered `InvalidCredentials`: it couldn't find the Firebase key. It worked after the key was checked on expo.dev, so `pg_net` stays and the fallback in ADR011 isn't needed |
| M-81 | Follow the README: start the voting in the browser with the app open, in the background, closed, and with the phone locked | A notification with the group's name each time; none for the owner — **Passed** (reported by the developer, 2026-12-29). A real start with the app closed and the phone locked; a test message with the app open and in the background |
| M-82 | Refuse the notifications after installing again | The app works and doesn't ask again — **Passed** (reported by the developer, 2026-12-29) |

### Story_023 — Review resolutions

Source: `code-review.md` → Story_023: *rework-required*, one blocking finding.

| Finding | Resolution |
| --- | --- |
| R-64 (blocking) | **Fixed**: the listener now passes on the address it receives, so the phone isn't asked for it again. Registering happens at most twice at the start and then stops. Test added in which the library calls the listener, like the real one. |
| R-65 | **Fixed**: as long as the phone isn't registered, the app tries again each time the user returns to it. Test added. |
| R-66 | **Fixed, smaller than suggested** (decided by the developer): the README is for the teacher, who gets the APK beforehand. It now says to install that APK and to confirm "Start voting", and the introduction mentions the Android app. No download link and no note about building on Windows. The README gets one more pass before the final upload. |
| R-67 | **Fixed**: the comment in `005_start_voting.sql` says to run `010_notifications.sql` again afterwards. |

Verification: `npx tsc --noEmit` and `npm test` (35 suites, 271 tests) pass. All 39 browser tests pass with the project's SQL on a temporary Postgres. Six mistakes made on purpose in the changed parts were noticed. Not checked: the fix of R-64 on a real phone (M-83).

| ID | Step | Expected |
| --- | --- | --- |
| M-83 | With the Android build of Story_024: install it, open the app, and look at `updated_at` in `push_devices` twice, a minute apart, with the app open | The time stays the same — **Passed** (reported by the developer, 2026-12-29) |
| M-84 | Run `npm run e2e` with the real test accounts | All 39 pass — **Passed** (reported by the developer, 2026-12-29) |

### Story_023 — Test resolutions

Source: `test-results.md` → Story_023: *pass*, no defects.

| Gap | Resolution |
| --- | --- |
| Nothing noticed if the layout stops registering the phone | **Test added**: `__tests__/screens/layout.test.tsx` |
| Nothing noticed if registering doesn't make the channel, or gives it a low importance | **Test added** in `src/services/pushService.test.ts` |

Verification: `npx tsc --noEmit` and `npm test` (36 suites, 273 tests) pass, and both tests notice the mistakes they are for. Only tests changed, so the browser tests weren't run again.

M-85 (TalkBack on the explanation) and M-86 (airplane mode) from `test-results.md` are in the device test run. Accepted: no test in the project checks who gets a message; that was tested on a temporary database.

## Story_024 — Open the group from the notification

- **Status:** implementation complete, R-68 and R-69 fixed; M-87 to M-89, and M-83 of Story_023, passed (reported by the developer, 2026-12-29). M-90 passed with the Android build of Story_030.
- **Date:** 2026-12-29

### What changed

| Part | Change |
| --- | --- |
| `pushService.ts` | `watchNotificationTaps`: gives the group of a tapped notification, each notification once. The browser version does nothing |
| `useNotificationTaps.ts` (new) | Goes back to the groups and then opens the group |
| `(app)/_layout.tsx` | Uses the hook (ADR011 §3) |

### Acceptance criteria

| AC | Covered by |
| --- | --- |
| 1 — Opens that group: app closed, in the background or open | `pushService.test.ts`, `notificationTap.test.tsx` (with the real router); on the phone in M-87 |
| 2 — Voting has ended: the group shows the result | The group page is opened again and loads the night (Story_019); M-89 |
| 3 — No longer a member: the existing message | The existing message of `getGroup` (`groupService.test.ts`); M-89 |
| 4 — Back goes to the groups | `notificationTap.test.tsx`: from the groups, the profile, this group, another group and the page for suggesting; M-87 |
| 5 — The old notification doesn't open the group again | `pushService.test.ts`; M-88 |

### Choices

- The app remembers on the phone which ten notifications were tapped last. Android can give the same tap again when the app is opened from the recent apps after it was closed; this was found in the library's Android code.
- Tapping while logged out opens the group after logging in.
- What was open closes, for example a search for a film.

### Verification

`npx tsc --noEmit` and `npm test` (37 suites, 288 tests) pass. Nine mistakes made on purpose were noticed. All 39 browser tests pass with the imitated Supabase. No new script for the database.

| ID | Step | Expected |
| --- | --- | --- |
| M-87 | Tap a notification with the app open, in the background, and closed; then go back | The right group opens each time; back shows your groups — **Passed** (reported by the developer, 2026-12-29) |
| M-88 | After M-87: close the app and open it from its icon. Also tap a notification with the app closed, leave the app with the back gesture, and open it from the recent apps | The groups open, not the old group — **Passed** (reported by the developer, 2026-12-29) |
| M-89 | Tap a notification after the voting has ended, and one of a group you have left | The result; "This group does not exist, or you are not a member." — **Passed** (reported by the developer, 2026-12-29) |

### Story_024 — Review resolutions

Source: `code-review.md` → Story_024: *pass-with-notes*, no blocking findings.

| Finding | Resolution |
| --- | --- |
| R-68 | **Fixed**: the "+" sheet on the groups page closes when another page opens. Test added. |
| R-69 | **Fixed**: the app remembers the last ten tapped notifications instead of one. Test added. |

Verification: `npx tsc --noEmit` and `npm test` (37 suites, 290 tests) pass. Four mistakes made on purpose in the changed parts were noticed.

| ID | Step | Expected |
| --- | --- | --- |
| M-90 | With the next Android build: open the "+" sheet on the groups page, tap a notification, go back and tap "+" | The group opens without the sheet; after going back, "+" opens the sheet again — **Passed** (reported by the developer, 2026-12-29) |

### Story_024 — Test resolutions

Source: `test-results.md` → Story_024: *pass with notes*, no defects.

| Point | Resolution |
| --- | --- |
| Nothing noticed if the app handles a tap while logged out | **Test added** in `notificationTap.test.tsx` |
| Nothing noticed if the newest tap is dropped when ten are remembered | **Test extended** in `pushService.test.ts` |
| Unit tests sometimes go over the limit of 5 seconds on a busy computer | **Limit raised** to 15 seconds (`testTimeout` in `package.json`) |

Verification: `npx tsc --noEmit` and `npm test` (37 suites, 291 tests) pass, and both mistakes are now noticed. Accepted: the two rare notes in `test-results.md` (two taps within a few milliseconds, and nonsense in the phone's storage); at most an old group opens once more.
