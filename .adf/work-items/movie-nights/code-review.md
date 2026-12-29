# Code Review — movie-nights

- **Reviewer:** code-reviewer agent (ADF Core)
- **Inputs:** `development-summary.md`, `stories.md`, `analysis.md` (CAP-011, CAP-012, CAP-013, CAP-014, CAP-015), `.adf/project-context.md`, ADR008, ADR009, ADR010, ADR011, ADR012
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

---

## Story_016 — Suggest a film for the next night

Reviewed on 2026-12-23 against the uncommitted working tree (`git diff` and the new files).

**Files reviewed:** `supabase/003_movie_nights.sql`, `src/types/MovieNight.ts`, `src/services/movieNightService.ts`, `src/hooks/useMovieNight.ts`, `src/components/MovieNightSection.tsx`, `FilmRow.tsx`, `PageContent.tsx`, `src/components/primitives/Screen.tsx`, `src/utils/format.ts`, `app/(app)/group/[id].tsx`, `app/(app)/group/[id]/suggest.tsx`, the new and changed tests, `cypress/e2e/suggest.cy.ts`, `films.cy.ts`, `cypress/support/commands.ts`, `README.md` and the changed ADF documents; for context `001_groups.sql`, `002_group_management.sql`, ADR003, ADR008, ADR009, ADR012, `ListRow`, `ErrorState`, `Toast`, `useToast`, `AppBar`, `groupService`, `filmService` and the installed Expo Router, React Native Web and `postgrest-js`

**Positive signals**
- **Access:** the tables have no rights and no policies. Both functions check membership themselves, have an empty `search_path` and can't be called without login. The helper and the trigger function can't be called from the app.
- **Races:** `suggest_film` locks the night before it checks the phase, the duplicate and the limit, so two requests at once are handled one after the other. `unique (night_id, tmdb_id)` is a second guard. Story_017 can rely on the same lock.
- **Existing data:** the trigger is created before the nights for existing groups are added, so no group is missed. Later scripts can replace `get_movie_night` and keep its rights, as long as its arguments stay the same.
- The poster address, title and synopsis are checked or shortened in the database.
- A slow older answer never replaces a newer night, and the foreground listener is removed when the page loses focus. Both are tested.

No finding needs a change to the SQL, so no new script is needed for this review.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-37 | Non-blocking (fix recommended) | `app/(app)/group/[id]/suggest.tsx:46-47` | Someone who goes back while a film is still being added is moved to another page when the answer arrives. `router.dismissTo` runs even when the search screen is gone, and it only looks for a group page, not for the same group. Tried with the real screens in a temporary Jest test: back twice, on the groups list → group A opens **in place of** the list, with nothing to go back to; back twice and then open group B → B's page turns into group A. On a slow connection this is easy to do with Android's back gesture. | Only navigate when the search screen is still in front, e.g. `if (navigation.isFocused())` with `useNavigation()`, and add a test. After going back once, the group page has already loaded and may miss the new film until the next refresh; that is acceptable. |
| R-38 | Non-blocking (fix recommended) | `src/components/MovieNightSection.tsx:33`, `app/(app)/group/[id].tsx:69-76`, `:82-84`, `:244-245` | A failed refresh removes what was already on screen. When the app returns to the foreground with a poor connection, the films and the button are replaced by an error. After a failed pull to refresh, the whole group page is replaced by an error without "Try again" (tried in the temporary test). Pulling down again does still work on the phone. Before this story the group loaded once per visit and after owner actions, so this was rare. | Show the full error only when there is nothing to show yet (`night === null`, `group === null`). Otherwise keep the content and show the message as a toast, or above the list. Also pass `onRetry={refresh}` to the page's `ErrorState`. This needs no cache, so it is separate from the offline stories. |
| R-39 | Non-blocking | `src/services/movieNightService.ts:12`, `:33` | Technical texts reach the user. Without a connection `postgrest-js` returns e.g. "TypeError: Network request failed", which appears on the group page and in the toast. `groupService` already does this, but this text now shows on the app's main page; `filmService` does use a readable text. | Pass on the message only for the database's own refusals (`error.code === 'P0001'`, the code of `raise exception`). Otherwise use "Could not load the movie night." or "Could not add this film." |
| R-40 | Non-blocking | `cypress/e2e/suggest.cy.ts:40-59` | No test in the repository checks that the tables themselves are closed (AC5, "directly"); the browser test only uses the two functions. The 32 SQL checks that do cover it are in a temporary folder. Stories 017 to 019 add scripts for the same tables, and a right granted by mistake would go unnoticed. | In the outsider test, take the headers of the intercepted request and send a `cy.request` for `/rest/v1/movie_nights` and `/rest/v1/movie_suggestions`; expect 403. |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — Existing group has an empty night | Met: SQL check, component test, M-33 |
| 2 — Film appears, also for others | Met: SQL check, screen and Cypress tests, M-34 |
| 3 — Fourth film refused | Met: SQL check, screen and Cypress tests |
| 4 — Duplicate refused | Met: SQL check, screen and Cypress tests, M-34 |
| 5 — Nothing for outsiders | Met: SQL check; the Cypress test covers the functions, not the tables (R-40) |
| 6 — Gone with the group | Met: SQL check |

The edge scenario "two members suggest the same film at the same moment" was judged by reading the SQL only; the temporary Postgres has one connection.

**Checks run in this review:** `npx tsc --noEmit` pass; `npx tsc --noEmit -p cypress` pass; `npx jest` pass (27 suites, 116 tests); the three SQL files with 32 checks on the temporary Postgres pass. R-37 and the pull to refresh part of R-38 were reproduced in a temporary Jest test outside the repository, with mocked services; not on a phone. Not run, because it contacts the real Supabase and TMDB: `npm run e2e`. M-33 to M-35 are taken from the developer's report. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 4 non-blocking)

**Next action:** preferably fix R-37 and R-38 before committing; R-39 and R-40 are small. Then run `npm test` and `npm run e2e` once more, and check on the phone: tap a film on a slow connection and go back twice right away.

---

## Story_026 — Remove a suggested film

Reviewed on 2026-12-24 against the uncommitted working tree (`git diff` and the new file).

**Files reviewed:** `supabase/004_remove_suggestion.sql`, `src/services/movieNightService.ts`, `src/components/MovieNightSection.tsx`, `ListRow.tsx`, `app/(app)/group/[id].tsx`, the changed tests, `cypress/e2e/suggest.cy.ts`, `README.md` and the changed ADF documents; for context `001_groups.sql` to `003_movie_nights.sql`, ADR009, ADR012, `architecture.md`, `useMovieNight`, `useToast`, `errors.ts`, `Dialog`, `StyledButton`, `IconButton`, `FilmRow`, `FilmPoster`, `Avatar`, the other screens that use `ListRow`, and the installed React Native and React Native Web

**Positive signals**
- **Access:** `remove_suggestion` checks login, membership, phase and ownership itself, has an empty `search_path` and can't be called without login. A film without a suggester can't be removed by a regular member by accident (`is distinct from`).
- **Races:** it locks the night first and only then reads the film, so a film that was removed in the meantime gets a clear refusal. Story_017 can rely on the same lock.
- **Deadlocks:** `suggest_film` takes the same lock first, and deleting a group goes from group to night to films, the same order. No deadlock between these was found.
- **Messages:** an outsider only gets "You are not a member of this group.", and only when they already know the random id of a film. No title, group or phase is revealed.
- A refused removal shows the reason and reloads the list, as ADR009 §4 asks.
- `ListRow`: the only tappable rows (groups, search results, members the owner can manage) have no button inside, so there are no nested touch targets. In the browser the plain rows add no extra tab stop.

No finding needs a change to the SQL, so the script doesn't have to be run again.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-41 | Non-blocking (fix recommended) | `app/(app)/group/[id].tsx:199-202` | The app says "Heat was removed" while Heat, with its bin icon, is still in the list until the reload is done. On a slow connection the toast can be gone before the film is. The confirm button of a next film also shows a spinner until then. If the reload fails, the film stays, next to an error. Reproduced in a temporary Jest test. | Reload first, then close the dialog and show the toast: `await removeSuggestion(…); await reloadNight(); setConfirm('none'); showToast(…)`. `reloadNight` never throws, so a failed reload still ends with the toast and the error above the list. |
| R-42 | Non-blocking | `app/(app)/group/[id].tsx:382` | Cancel, the backdrop and Android's back button still close the dialog while the film is being removed. It looks cancelled, but the film is removed anyway. If the dialog of another film was opened meanwhile, it closes by itself when the first request finishes (reproduced in the temporary test). The other dialogs on this page already behaved this way. Waiting for the reload (R-41) makes this moment longer. | Ignore closing while busy: `onCancel={() => { if (!isBusy) setConfirm('none'); }}`. This fixes all dialogs on the page. |
| R-43 | Non-blocking (fix recommended) | `src/components/ListRow.tsx:45-46`, `:60`, `app/(app)/group/[id].tsx:297`, `:311` | Only the text block of a plain row is now one item for a screen reader; what stands before and after it is separate. In the member list, TalkBack probably stops at the initials ("AN"), then the name, then "you", where it used to be one stop. This affects every row for a regular member, and the owner's own row. The film icon that replaces a missing poster may become an extra stop too, although `FilmPoster` says screen readers skip it. Found by reading the code, not tried on a phone. | Hide the decorative part: put `leading` in a `<View aria-hidden>`. Move "you" into `titleAccessory`, next to the crown, so it is read with the name. Tests that look for the poster may then need `includeHiddenElements`. Check with TalkBack together with M-39, on a film row **and** a member row. |
| R-44 | Non-blocking | `.adf/project-context.md:42`, `README.md:40`, `.adf/architecture/architecture.md:117` | "Implemented today" and the README's screens table don't mention removing a film. The architecture still plans `004_push_notifications.sql`, but number 004 is now taken; two scripts with the same number would make the run order unclear. | Add removing to both descriptions, and drop the fixed number from the planned script in `architecture.md`, e.g. "a new numbered script". |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — Own film disappears, another can be suggested | Met: SQL check, screen and Cypress tests, M-39; it disappears only after the reload (R-41) |
| 2 — No option for someone else's film, direct request refused | Met: SQL check, component and Cypress tests |
| 3 — Owner removes any film | Met: SQL check, component and Cypress tests |
| 4 — Refused once voting has started | Met: SQL check for both phases, component test; can't be tried in the browser before Story_017 |

**Checks run in this review:** `npx tsc --noEmit` pass; `npx tsc --noEmit -p cypress` pass; `npx jest` pass (29 suites, 136 tests); the SQL checks of Story_016 and the 23 of Story_026 on the temporary Postgres pass. Locking and deadlocks were judged by reading the SQL only, because the temporary Postgres has one connection. R-41 and R-42 were reproduced in a temporary Jest test outside the repository, with mocked services; not on a phone. Not run, because it contacts the real Supabase and TMDB: `npm run e2e`. M-38, M-40 and the removing part of M-39 are taken from the developer's report; TalkBack has not been reported yet. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 4 non-blocking)

**Next action:** preferably fix R-41 and R-43 before committing, with R-42 as one extra line; R-44 is small. Then run `npm test` and `npm run e2e` once more, and finish the TalkBack part of M-39.

## Story_017 — Start the voting

Reviewed on 2026-12-27 against the uncommitted working tree (`git diff` and the three new files).

**Files reviewed:** `supabase/005_start_voting.sql`, `src/services/movieNightService.ts`, `src/components/MovieNightSection.tsx`, `app/(app)/group/[id].tsx`, the changed tests, `cypress/e2e/voting.cy.ts`, `cypress/e2e/suggest.cy.ts`, `cypress/support/groupPage.ts`, `README.md` and the changed ADF documents; for context `001_groups.sql` to `004_remove_suggestion.sql`, analysis §3.3, ADR009, ADR012, `useMovieNight`, `useToast`, `Dialog`, `StyledButton`, `ListRow`, `Toast` and the suggest screen

**Positive signals**
- **Access:** `start_voting` checks login, ownership, phase and number of films itself, has an empty `search_path` and can't be called without login. Someone who isn't the owner never learns the phase or the number of films.
- **Races:** it locks the night first and only then checks the rules, like `suggest_film` and `remove_suggestion`. Films can't change while they are counted, and a second start sees that the voting has already started. An ownership transfer that finished while it waited is seen too.
- **Deadlocks:** after locking the night, it doesn't wait for any other lock, so it can't be part of a deadlock. That includes transferring ownership, leaving and deleting the group.
- **Outdated screens:** the request uses the night's id, and after a refusal both the group and the night are reloaded. A former owner loses the button, and a started voting becomes visible.
- **Dialog:** it stays locked until the night is reloaded, so a second tap or Cancel does nothing meanwhile.
- With too few films there is a readable line of text instead of a disabled button, which also works for a screen reader.

No finding needs a change to the SQL or the app code, so the script doesn't have to be run again.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-45 | Non-blocking | `README.md:40`, `.adf/project-context.md:99` | The README's screens table doesn't say that the owner can start the voting. The project context still says the night's tables are only reached through `get_movie_night`, `suggest_film` and `remove_suggestion`. | Add "from 2 films the owner can start the voting" to the Group row, and `start_voting` to the list of functions. |
| R-46 | Non-blocking | `__tests__/screens/group.test.tsx:184-196` | No test notices when the dialog closes and "Voting has started" appears before the night is reloaded, the mistake of R-41. With those lines swapped in a temporary copy of the project, all 37 tests of the page and the section still passed. The current code has the right order. | Add a test with a slow reload, like the one for R-41: until the reload is done, the dialog stays open and there is no message. |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — Owner starts and confirms, others see it | Met: SQL check, screen and Cypress tests |
| 2 — Fewer than 2 films: not possible, and it says how many are needed | Met: SQL check, component and Cypress tests |
| 3 — No button for members, direct request refused | Met: SQL check, component and Cypress tests |
| 4 — Adding a film is refused, the page shows the voting | Met: SQL check, component and Cypress tests. The refusal appears on the search screen; the group page shows the voting after going back, because it reloads on focus. That last step was judged by reading, not tried as one flow |
| 5 — Starts only once | Met: SQL check, screen and Cypress tests; two requests at the same instant only judged by reading |

**Checks run in this review:** `npx tsc --noEmit` pass; `npx tsc --noEmit -p cypress` pass; `npx jest` pass (29 suites, 159 tests); the 21 SQL checks of Story_017 and the earlier ones of Story_016 and Story_026 on the temporary Postgres pass. Four mistakes made on purpose in a temporary copy of the group page: the tests noticed three (no reload after a refusal, reloading only the night, dialog not locked), not the fourth (R-46). Locking and deadlocks were judged by reading the SQL only, because the temporary Postgres has one connection. Not run, because it contacts the real Supabase and TMDB: `npm run e2e`. M-43, M-45 and the browser part of M-44 are taken from the developer's report. Accessibility was judged by reading; not tried on a phone or with TalkBack. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 2 non-blocking)

**Next action:** update the two documents (R-45) and preferably add the test (R-46), then run `npm test` once more. The story can go to testing.

## Story_018 — Vote yes or no on each film

Reviewed on 2026-12-28 against the uncommitted working tree (`git diff` and the six new files).

**Files reviewed:** `supabase/006_votes.sql`, `src/types/MovieNight.ts`, `src/services/movieNightService.ts`, `src/services/filmService.ts`, `src/hooks/useVoting.ts`, `src/components/VotingCard.tsx`, `VoteButtons.tsx`, `MovieNightSection.tsx`, `FilmPoster.tsx`, `src/utils/format.ts`, `app/(app)/group/[id]/vote.tsx`, `app/(app)/group/[id].tsx`, all new and changed tests, `cypress/e2e/voting.cy.ts`, `README.md` and the changed ADF documents; for context `001_groups.sql` to `005_start_voting.sql`, analysis §3.5, ADR009, ADR012, `useMovieNight`, `useToast`, `StyledButton`, `EmptyState`, `Toast`, `PageContent`, `Screen`, `AppBar` and `errors.ts`

**Positive signals**
- **Secrecy:** nobody has rights on `movie_votes`, and there is no policy. `get_movie_night` only returns the caller's own votes and two numbers.
- **Rules in the database:** `cast_vote` locks the night first and then checks membership, phase and an earlier vote. The primary key also prevents a second vote.
- **Safe to run again:** the table and index are only made when missing, and the functions keep their signatures and rights.
- **Members who change:** progress is counted over the current members, so someone who joins counts straight away and someone who left doesn't.
- **One vote at a time:** a second tap while a vote is being saved does nothing, on either button. A test notices when this lock is removed.
- **Current numbers:** the night is reloaded after the last vote, and the group page reloads when you go back to it.
- The film's title and the buttons stay in place while a long synopsis scrolls.

No finding needs a change to the SQL, so the script doesn't have to be run again.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-47 | Non-blocking (fix recommended) | `src/hooks/useVoting.ts:36-39`, `app/(app)/group/[id]/vote.tsx:36` | When a vote is saved but the answer gets lost, the reload finds the vote and the next film appears, together with "Something went wrong. Check your connection and try again." Someone who does try again votes on the next film by mistake, and can't change that. Tried in a temporary copy: after the lost answer on film 1, a second tap on Yes was saved for film 2. The existing test (`vote.test.tsx:79`) only checks that the next film appears, not the message. The development summary describes this case differently: it says voting again gives "You already voted on this film." | After the reload, don't show an error when the film now has the vote that was just given. `reload` can return the night for this. Extend the test: next film, no message. Correct the line under "Choices". |
| R-48 | Non-blocking (fix recommended) | `src/hooks/useVoting.ts:40-43`, `src/components/VoteButtons.tsx` | A double tap can vote on two films. The buttons work again as soon as the vote is saved, and the next film's buttons are in the same place. If saving is faster than the second tap, that tap counts for a film the member hasn't seen, and it can't be changed. Tried in a temporary copy with an answer after 100 ms and 250 ms between the taps: both films got a yes. The current test only covers a second tap during saving. | Ignore taps for a short time (about half a second) after a new film appears, and test it with a fast answer. |
| R-49 | Non-blocking (fix recommended) | `app/(app)/group/[id]/vote.tsx:54-62`, `src/components/primitives/EmptyState.tsx:17` | After the last vote, a screen reader isn't told that you are done. The film's live region and the button that had the focus both disappear, and "You're done." is not in a live region. Every earlier vote is announced, only the last one isn't. Found by reading, not tried with TalkBack. | Make the "You're done." part a polite live region and add this step to M-49. |
| R-50 | Non-blocking | `src/components/StyledButton.tsx:31`, `src/components/VoteButtons.tsx` | In the browser, every vote takes the keyboard focus away. `StyledButton` is a real `<button>` there and becomes `disabled` while saving. Tried with a small test page in headless Edge: the focus moves to the page and doesn't come back when the button works again. Someone using a keyboard or a desktop screen reader has to find the buttons again for every film. `StyledButton` already did this, but here the same buttons are used again and again. | Give the focus back to the pressed button after saving, or leave it for the accessibility check in Story_029 and note it there. |
| R-51 | Non-blocking | `src/components/VotingCard.tsx:29`, `__tests__/screens/vote.test.tsx` | No test notices when `key={film.tmdbId}` is removed. Then a poster that failed to load also hides the poster of the next film, and a long synopsis starts halfway. With the key removed in a temporary copy, all 93 tests of the two screens, the components and the hooks still passed. The current code is right. | Add a test: film 1's poster fails to load, vote, and film 2 shows its own poster. |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — Vote saved, next film appears | Met: screen and Cypress tests; see R-48 for a fast double tap |
| 2 — Only the remaining films later | Met: screen and Cypress tests |
| 3 — Done, and how many members have finished | Met: screen, component and Cypress tests |
| 4 — A vote that can't be saved keeps the film and tells the member | Met: screen and Cypress tests. The message is wrong when the vote was saved after all (R-47) |
| 5 — No access to the votes of others | Met: SQL read, Cypress test (direct request refused with 403) |
| 6 — Every film can be read and voted on with a screen reader | Met in code for reading and voting; the end isn't announced (R-49). TalkBack itself is M-49 |

**Checks run in this review:** `npx tsc --noEmit` pass; `npx tsc --noEmit -p cypress` pass; `npm test` pass (30 suites, 177 tests). In a temporary copy: two extra tests for R-47 and R-48, and six mistakes made on purpose. The tests noticed four (no reload after the last vote, no reload after a refusal, buttons never working again, no lock). They didn't notice the missing key (R-51), nor the message no longer being lifted above the buttons, which is layout and was not made a finding. The SQL, including locking and deadlocks, was judged by reading only. Not run, because it contacts the real Supabase and TMDB: `npm run e2e`. M-46 to M-48 and the SQL checks are taken from the developer's report. Layout at small widths was judged by reading; nothing was tried on a phone. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 5 non-blocking)

**Next action:** fix R-47 and R-48 first, because a wrong vote can't be changed yet, then R-49. R-51 is a small test; R-50 can wait for Story_029. Run `npm test` again, then the story can go to testing.

## Story_019 — See which film won

Reviewed on 2026-12-28 against the uncommitted working tree (`git diff` and the three new files).

**Files reviewed:** `supabase/007_winner.sql`, `src/types/MovieNight.ts`, `src/services/movieNightService.ts`, `src/components/WinnerCard.tsx`, `MovieNightSection.tsx`, `FilmRow.tsx`, `src/utils/format.ts`, `app/(app)/group/[id]/vote.tsx`, all new and changed tests, `cypress/e2e/voting.cy.ts`, `README.md` and the changed ADF documents; for context `001_groups.sql` to `006_votes.sql`, analysis §3.5 and §3.6, ADR009, ADR012, `useVoting`, `useMovieNight`, `app/(app)/group/[id].tsx`, `VotingCard`, `FilmPoster`, `ListRow`, `EmptyState` and `TODO.md`

**Positive signals**
- **Ends exactly once:** the last vote, the count and the winner are one transaction behind the lock on the night. A second last vote waits, and then sees the first one.
- **Fair and final:** a tie is decided by `random()` between the films with the most votes, and the outcome is stored. It stays the same when members leave or join, or when an account is deleted.
- **Secrecy:** the winner and the yes votes are empty until the end. Afterwards there is only a number per film. The two internal functions can't be called by the app.
- **Reusable:** `finish_night` and `finish_when_everyone_voted` are separate. Small trial versions of Story_020 and Story_028 worked with both unchanged.
- **Lost answers:** when the last vote is saved but its answer or the reload gets lost, trying again shows the winner, without a wrong error.
- The app doesn't sort or count, so every member sees the order of the database.

No finding changes what the SQL does, so no script has to be run again.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-52 | Non-blocking (fix recommended) | `supabase/006_votes.sql:3` | The script still says "running it again is safe", but since `007_winner.sql` that is no longer true. Someone who runs only 006 again gets the old `get_movie_night` back, without a winner. Every finished night then says "No winner. Nobody said yes to any of the films.", also when there is a winner. Tried on the temporary Postgres and with the group page's component. Nothing is lost: running 007 again brings the winner back. The warning is only in 007 and the development summary, and the summary only mentions the automatic end. | Add to the comment at the top of 006: "After running this again, also run 007_winner.sql again." Only a comment, so nothing has to be run. Complete the line under "Known limits". |
| R-53 | Non-blocking (fix recommended) | `cypress/e2e/voting.cy.ts:139-172` | No test in the project runs the SQL for a tie (AC3) or for no winner (AC4). The browser tests only have a clear winner, and the unit tests use made-up answers. The 24 SQL checks do cover both, but they are in a temporary folder. If a later script replaces `finish_night` and loses `s.yes_votes > 0`, a film without a yes wins and every test in the project still passes. ADR009 relies on Cypress for these rules, and the story asks for "refreshing after a tie keeps the winner". | Add a browser test with groups of only the owner: two times no gives "No winner."; two times yes gives the line about the tie, and the same winner after `cy.reload()`. |
| R-54 | Non-blocking | `src/components/WinnerCard.test.tsx:7-9`, `src/components/WinnerCard.tsx:41` | No unit test notices when the winner's poster is gone. Every winner in the tests has `posterPath: null`, and nothing checks the placeholder either. In a temporary copy, all 76 tests of the screens and components involved still passed without the poster, with the small size, and with a poster that is always the placeholder. The current code is right. | Give the winner a `posterPath` in one test and check that the poster's address contains it. |
| R-55 | Non-blocking | `src/hooks/useVoting.ts:39`, `README.md:72` | Two texts are behind. The comment "Loads how many members are done" doesn't say that this reload now also shows the winner (AC1). The README roadmap has one open item for the results and the new night, so the finished part looks as if it isn't built. | Change the comment to "Loads how many members are done, or the winner". Split the roadmap item: results ticked, new night open. |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — The last missing vote ends the voting and shows the winner | Met: SQL check, screen and Cypress tests |
| 2 — Same winner and yes votes for everyone, not who voted what | Met: SQL check, component and Cypress tests |
| 3 — A tie is picked at random, once, for everyone | Met: SQL check (60 ties) and component test; no lasting test of the SQL (R-53) |
| 4 — No winner without a yes | Met: SQL check and component tests; no lasting test of the SQL (R-53) |
| 5 — A vote after the end is refused and the result is shown | Met: SQL check, screen and Cypress tests |

**Checks run in this review:** `npx tsc --noEmit` pass; `npx tsc --noEmit -p cypress` pass; `npm test` pass (31 suites, 196 tests); the SQL checks t019 (24), t018, t017, t026 and test all pass on the temporary Postgres. Extra SQL trials there: 006 again after 007, deleting a finished night, deleting the account that suggested the winner, and trial versions of Story_020 and Story_028. In a temporary copy: four extra tests (lost reload, lost answer and reload, the answer of an old 006, the poster) and eight mistakes made on purpose. The tests noticed five; the three they missed are all about the poster (R-54).

Judged by reading only: two last votes at the same instant, and leaving, removing, joining, transferring ownership or deleting the group at the same moment (the temporary Postgres has one connection). No deadlock was found: voting locks the night and never waits for the group. Deleting an account from the dashboard at the instant of a last vote could make one of the two fail; keep that in mind when "Delete account" is built. Contrast, reading order and small widths were also judged by reading. Whether TalkBack reads the winner by itself, and whether it is annoying that the group page can do so on every visit, is for M-56. Not run, because it contacts the real Supabase and TMDB: `npm run e2e`. M-53 to M-55 are taken from the developer's report. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 4 non-blocking)

**Next action:** fix R-52 and R-53 first, then the small ones R-54 and R-55. Run `npm test` and `npm run e2e` again, then the story can go to testing.

## Story_020 — End the voting early

Reviewed on 2026-12-28 against the uncommitted working tree (`git diff` and the new `supabase/008_end_voting.sql`).

**Files reviewed:** `supabase/008_end_voting.sql`, `src/services/movieNightService.ts`, `src/components/MovieNightSection.tsx`, `src/utils/format.ts`, `app/(app)/group/[id].tsx`, all changed tests, `cypress/e2e/voting.cy.ts`, `README.md` and the changed ADF documents; for context `002_group_management.sql`, `005_start_voting.sql`, `007_winner.sql`, analysis §3.6, ADR009, `useMovieNight`, `useVoting`, `useToast`, `Dialog`, `StyledButton` and `vote.tsx`

**Positive signals**
- **Small and consistent:** `end_voting` has the same lock, order of checks and permissions as `start_voting`, and reuses `finish_night`. The winner is decided in one place only.
- **Same instant as a last vote:** both functions lock the night first. The second one waits and then sees that the voting has ended, so there is one result.
- **Ownership:** the database decides. A former owner is refused, and the page then reloads the group, so the button disappears.
- **Dialog:** Cancel and a second tap do nothing while busy, and the winner is on the page before "Voting has ended" appears.
- The direct request by a member is tested in the browser tests, not only the missing button.

No finding changes the SQL, so no script has to be run again.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-56 | Non-blocking | `app/(app)/group/[id].tsx:118-122` | The dialog keeps asking to end a voting that has already ended. Scenario: the page is a bit old, the last member has just voted, and the owner taps "End voting". The reload brings the winner, but the dialog stays open over it with "Only the votes given so far count." Confirming only gives "The voting has already ended." If the voting was ended early on the owner's other device, the dialog even says "1 member hasn't finished voting." Reproduced in a temporary Jest test. Nothing goes wrong with the result. | Close the dialog when the reloaded night is no longer `VOTING`, but only if it is still this dialog: `setConfirm((current) => (current === 'endVoting' ? 'none' : current))`. Tried in the copy: the dialog closes and the existing tests pass. Add a test for it. |
| R-57 | Non-blocking | `__tests__/screens/group.test.tsx:275-282`, `app/(app)/group/[id].tsx:246-250`, `:279` | Two mistakes in the dialog go unnoticed by the unit tests. With `>= 0` instead of `> 0` it says "0 members haven't finished voting."; this can happen when the last unfinished member is removed or leaves (until Story_028). With `danger: false` the button is no longer red, which the development summary names as a choice. All 61 tests of the page, section and texts still passed. The current code is right. | Add a test with `membersDone` equal to `memberCount` while still `VOTING`, which expects only "Only the votes given so far count." The colour is optional. |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — The owner ends it, the votes so far decide | Met: SQL check, screen and Cypress tests |
| 2 — Nobody voted: no winner | Met: SQL check; the page for it is tested in Story_019 |
| 3 — Not offered to members, direct request refused | Met: SQL check, component and Cypress tests |

**Checks run in this review:** `npx tsc --noEmit` pass; `npx tsc --noEmit -p cypress` pass; `npm test` pass (31 suites, 206 tests); the SQL checks t020 (16), t019, t018, t017 and t026 pass on the temporary Postgres. In a temporary copy: five extra tests (last vote while the dialog opens, ended early elsewhere, ownership moved, failed reload, Cancel and a second tap while busy) and seven mistakes made on purpose, of which the tests noticed five (R-57 has the other two).

Judged by reading only: the end and a last vote at the same instant (the temporary Postgres has one connection), a member on the voting screen when the owner ends it, contrast, reading order and small widths. When the reload behind the dialog fails, the dialog keeps the last known number and the error is on the page behind it; this is acceptable, because the database still decides. Not run, because it contacts the real Supabase: `npm run e2e` (M-62). M-60 and M-61 are taken from the developer's report. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 2 non-blocking)

**Next action:** fix R-56 and add the test of R-57; both are a few lines. Run `npm test` again and finish M-62, then the story can go to testing.

## Story_021 — Start a new night

Reviewed on 2026-12-28 against the uncommitted working tree (`git diff` and the new `supabase/009_new_night.sql`).

**Files reviewed:** `supabase/009_new_night.sql`, `src/services/movieNightService.ts`, `src/components/MovieNightSection.tsx`, `app/(app)/group/[id].tsx`, all changed tests, `cypress/e2e/voting.cy.ts`, `README.md` and the changed ADF documents; for context the SQL scripts 002 to 008, BR-NEW-001/002, ADR009, `useMovieNight`, `useVoting`, `Dialog`, `StyledButton`, `vote.tsx` and `suggest.tsx`

**Positive signals**
- **Lock order:** `start_new_night` locks the group and then the night, the same order as `delete_group` and leaving as the last member. No other function locks a night and then its group, so the comment in the script is right.
- **Only once:** the function takes the id of the old night. A second request finds nothing and can't touch the new films.
- **Clean start:** films, votes and `winner_id` go with the old night, and other groups are untouched. It also works after the account of a voter was deleted.
- **Outdated pages:** ending or starting the voting, voting on or removing a film of the old night is refused with a readable reason.
- **Lost answer or failed reload:** after a lost answer the page loads the new night by itself. When only the reload fails, the old result stays with an error, and trying again is harmless.

No finding changes the SQL, so no script has to be run again.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-58 | Non-blocking | `app/(app)/group/[id].tsx:226-227`, `:340` | The dialog stays open when the night behind it is replaced, and confirming then uses the id of the newer night. Scenario: the owner opens "Start a new night?" on the phone, switches away, starts the new night on the computer and returns to the phone. The page reloads, but the dialog still says "The films and votes of this night will be deleted." over the new films. Confirming only gives "The voting hasn't ended yet." If that newer night is also finished by then, confirming deletes its result. That is rare, but can't be undone, and ADR009 says an outdated screen never affects a newer night. Both reproduced in temporary Jest tests. | Close this dialog when the id of the night changes: a `useEffect` on `night?.id` with `setConfirm((current) => (current === 'newNight' ? 'none' : current))`. Tried in the copy: both cases are solved and the existing page tests pass. Add a test for it. |
| R-59 | Non-blocking | `cypress/e2e/voting.cy.ts:285-313`, `supabase/009_new_night.sql:33-35` | No test in the project checks that a new night is refused while the voting is open. If a later script replaces the function and loses that check, a direct request or the outdated dialog of R-58 deletes a running voting with all its votes, and no test would notice (found by reading and searching the tests). Tried on the temporary Postgres: without the check the voting is gone. The current SQL is right, but only the temporary SQL checks cover it, while ADR009 expects the browser tests to cover the rules. | In "asks the owner first, then starts only once", add `expectRefused('start_new_night', "The voting hasn't ended yet.")` at the end. The owner is logged in there and the voting is open. Not run in this review. |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — An empty night, with or without a winner | Met: SQL check, component, screen and Cypress tests |
| 2 — Old result gone, 3 films each again | Met: SQL check; Cypress for the old result and one new film |
| 3 — Not offered to members, direct request refused | Met: SQL check, component and Cypress tests |
| 4 — Twice makes one night, new films are kept | Met: SQL check, screen and Cypress tests |

**Checks run in this review:** `npx tsc --noEmit` pass; `npx tsc --noEmit -p cypress` pass; `npm test` pass (31 suites, 217 tests); the SQL checks t021 (20), t020, t019, t018, t017, t026 and t016 pass on the temporary Postgres, plus nine extra steps (deleted account, outdated requests, deleted group). In a temporary copy: five extra page tests (the two cases of R-58, failed reload, lost answer, Cancel and a second tap while busy) and eight mistakes made on purpose. The tests noticed seven; the eighth is only the colour of the dialog button, which needs no test.

Judged by reading only: the lock order and requests at the same instant (the temporary Postgres has one connection), the voting and suggest screens of other members during a new night, wording, button order, screen reader labels and small widths. Accepted: when the group itself was deleted elsewhere, the message is "A new night has already started."; the page then also shows that the group can't be loaded. Someone whose suggest screen was still open from the old night adds the film to the new one, which is harmless. Not run, because it contacts the real Supabase: `npm run e2e` (M-67). M-65 and M-66 are taken from the developer's report. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 2 non-blocking)

**Next action:** fix R-58 with its test and add the line of R-59. Run `npm test` again and finish M-67, then the story can go to testing.

## Story_022 — Vote by swiping

Reviewed on 2026-12-28 against the uncommitted working tree (`git diff` and the new `SwipeCard.tsx` and `SwipeCard.test.tsx`).

**Files reviewed:** `src/components/SwipeCard.tsx` and its test, `app/(app)/group/[id]/vote.tsx`, `app/+html.tsx`, `__tests__/screens/vote.test.tsx`, `cypress/e2e/voting.cy.ts`, `README.md` and the changed ADF documents; for context ADR012, `useVoting`, `useMovieNight`, `VotingCard`, `VoteButtons`, `PageContent`, `Screen`, `FilmPoster`, and in `node_modules` React Native's `PanResponder`, `JSResponderHandler`, `SurfaceMountingManager` and `ReactScrollView`, and the responder system and `ScrollView` of react-native-web

**Positive signals**
- **One path:** a swipe and a button call the same `handleVote`, so saving, messages and the lock against double votes are the same.
- **Android, by reading:** once the card has the gesture, React Native keeps the touches away from the `ScrollView` inside it, so the list can't take over a swipe. When the list scrolls first, React Native cancels the touch for the card, so scrolling can't vote.
- **Browser:** a swipe still counts when the mouse is released outside the card. After a cancelled touch or when the window loses focus, the card comes back without a vote.
- **Order of events:** a fast and a slow failed save both bring the card back. The next film starts in the middle. It also works in React's strict mode.
- **Accessibility:** the buttons stay, the icons are hidden from screen readers, and yes and no differ in icon as well as colour.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-60 | Non-blocking | `src/components/SwipeCard.tsx:58-59`, `:81-83` | A finger that went down on the previous film can still vote on the next one. `draggedId` is set when the card starts to react, not when the finger goes down. Scenario: a member taps No on a slow connection and, while it is saving, starts to drag the same film. The card is off, so nothing moves. Then the vote is saved, the next film appears under the moving finger, and the card starts to react after all. Moving on past the limit and letting go more than 500 ms after the new film appeared votes on that film. The member does see it move, but a vote can't be changed, and the development summary says such a swipe does nothing. Reproduced in a temporary Jest test with the real card and screen. | Set `draggedId` when the first finger goes down (`onStartShouldSetPanResponderCapture`, only with one touch, returning `false`) instead of in `onPanResponderGrant`, and let `isSwipe` also require that it equals the current `cardId`. Tried in the copy: the vote is gone and the existing tests pass. Add a test for it. |
| R-61 | Non-blocking | `src/hooks/useVoting.ts:34`, `app/(app)/group/[id]/vote.tsx:39-42` | A quick swipe on a new film is ignored without a reason. Within 500 ms after a vote is saved, `vote` gives `false`, so a long, correct swipe makes the card fly off and come back, with no vote and no message. Scenario: a member who already knows the films swipes through them quickly. The pause was made for the second tap of a double tap (R-48); a swipe that starts on the new film can't be meant for the previous one. Reproduced in a temporary Jest test (let go after 450 ms). How often it happens can only be seen on the phone. | After fixing R-60, skip the pause for swipes, for example with a second parameter on `vote`. Tried in the copy: the second swipe votes and the existing tests pass. Or keep the pause on purpose, write that down, and look at it in M-72. |
| R-62 | Non-blocking | `src/components/SwipeCard.tsx:71`, `:94` | The card doesn't leave the screen completely. It moves exactly one screen width but is also turned 8 degrees, so a lower corner stays in view until the vote is saved. Calculated for a card of 384 × 620: about 41 px of the card and up to 17 px of the synopsis text at the bottom. It shows with a long synopsis on a slow connection. Calculated, not seen on a screen. | Let it fly further, for example 1.25 times the width. By calculation that is enough at 360, 384 and 412 px; the existing tests pass with it. |
| R-63 | Non-blocking | `src/components/SwipeCard.tsx:10`, `:37`, `src/components/SwipeCard.test.tsx:65-88` | The limit on phones is not tested, and its comment is the wrong way round. The tests run at a width of 750, where the limit is always 120 px. Phones up to 400 px wide use 30% of the width (108 px at 360). Changing `0.3` to `0.9` in the copy breaks no test. The comment says a smaller part of the width is enough on narrow screens, but that is true for wide ones. | Add a test at 360 px wide: 107 comes back, 108 votes. Change the comment to, for example, "On wide screens a smaller part of the width is enough". |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — A long swipe votes, the next film appears | Met, except for a quick swipe right after a vote (R-61): component, screen and Cypress tests |
| 2 — A short swipe comes back | Met: component and Cypress tests; the phone limit is untested (R-63) |
| 3 — Icon and colour while dragging | Met: component test |
| 4 — A long synopsis scrolls without a vote | Met by the component test and by reading; on the phone in M-72 |
| 5 — Comes back with a message when not saved | Met: component and screen tests, and tried here with both together |
| 6 — The buttons work as before | Met: the existing tests of Story_018 pass unchanged |

**Checks run in this review:** `npx tsc --noEmit` pass; `npx tsc --noEmit -p cypress` pass; `npm test` pass (32 suites, 236 tests). In a temporary copy: four extra tests with the real card inside the voting screen (R-60, R-61, a fast and a slow failed save), eight tests of the card with react-native-web in a simulated browser (mouse, touch, scrolling, cancelled touch, losing focus, selecting text, context menu, dragging an element), one mistake made on purpose (R-63), and the suggested changes of R-60 to R-62. The imitated finger in `SwipeCard.test.tsx` follows the same order of calls as `PanResponder` expects.

Judged by reading only: everything about Android, two fingers, rotation, layout at 360, 384 and 412 px and on wide screens, screen readers and the documents. For M-72: a real finger, smoothness, the back gesture, and scrolling and `overscroll-behavior-x` in Chrome; a simulated browser doesn't scroll or go back by itself. Accepted: `overscroll-behavior-x` holds for the whole app, so swiping back with a touchpad may also stop working on other pages; the app has its own back button. Selecting text doesn't stop a swipe by itself, as the comment at `SwipeCard.tsx:122` says, but dragging text that is already selected does, so `userSelect: 'none'` is needed. Not run, because it contacts the real Supabase: `npm run e2e` (M-71). M-70 is taken from the developer's report. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 4 non-blocking)

**Next action:** fix R-60 with its test, then decide on R-61, and take R-62 and R-63 along. Run `npm test` again and finish M-71, then the story can go to testing.

## Story_023 — Get a notification when voting starts

Reviewed on 2026-12-29 against the uncommitted working tree (`git diff` and the new files).

**Files reviewed:** `supabase/010_notifications.sql`, `src/services/pushService.ts`, `pushService.web.ts`, `src/hooks/usePushRegistration.ts`, `src/components/NotificationPrompt.tsx` and their tests, `app/(app)/_layout.tsx`, `app/(app)/group/[id].tsx`, `__tests__/screens/group.test.tsx`, `__tests__/config/appIdentity.test.ts`, `app.json`, `assets/notification-icon.png`, `.gitignore`, `package.json`, `README.md` and the changed ADF documents; for context ADR011, CAP-013, `001`, `002`, `003`, `005`, `006` and `009` of the SQL files, `Dialog`, `useAuthStore`, `authService`, and the JavaScript and Kotlin source of `expo-notifications` 58.1.12

**Positive signals**
- **Starting the voting:** `start_voting` is the same as in `005_start_voting.sql`, with only the notification block added. An error while sending is caught, so the voting starts anyway. `pg_net` sends after the change is saved.
- **Receivers:** only members at that moment, never the person who starts. Two phones of one member both get the message.
- **Rights:** the table and `notify_voting_started` are closed to the app. Only a logged-in user can register a phone, and only for themselves.
- **Platforms:** the library is not loaded in Expo Go, on iOS or in the browser.
- **Secrets:** `google-services.json` has no private key in it, and `.gitignore` covers Firebase's name for the service account key.

### Blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-64 | Blocking | `src/hooks/usePushRegistration.ts:19-24`, `src/services/pushService.ts:81`, `:93-98` | The app keeps registering the phone without end. Asking for the phone's address also calls the listener for a new address, even when the address is the same (`PushTokenModule.kt`: `promise.resolve(token)`, then `onNewToken(token)`). The listener registers again, which asks for the address again. Expo warns about this in `TokenEmitter.ts`: "it triggers the listener and may lead to an infinite loop". Scenario: every logged-in member who allowed notifications, as long as the app is open. Each round sends a request to Expo and one to Supabase, and doesn't wait for the previous ones. It costs battery and data, and may reach request limits. The user sees nothing, so M-79 to M-82 can pass. Reproduced in a temporary Jest test with the real JavaScript of the library and an imitation of the native part, which answers after 10 ms: 77 requests to Expo and 68 to Supabase in 2 seconds, and it also goes on offline. The speed on a real phone was not measured. The existing tests replace the whole library, so they can't notice it. | Pass the address that the listener receives on to `registerPushDevice`, and give it to `getExpoPushTokenAsync` as `devicePushToken`. The library then doesn't ask the phone again. Tried in the copy: 2 registrations at the start, then it stops, and the existing Jest tests pass. The call without an argument in `usePushRegistration.test.ts:44` then needs one for `tsc`. Add a test that the received address is passed on. Check on the phone that `updated_at` in `push_devices` stays the same while the app is open. |

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-65 | Non-blocking (fix recommended) | `src/hooks/usePushRegistration.ts:15-35`, `README.md:63` | Allowing notifications later in Android's settings doesn't work until the app is really restarted. The hook only registers when it is first shown or when the user changes. Scenario: a member says "Not now", allows notifications in Android's settings and goes back to the app, as the README says. The app was still in memory, so nothing is registered and no notification arrives. The same happens after tapping "Turn on" without a connection: there is no new attempt when the phone is online again. Found by reading; the temporary test confirms that nothing listens for the app coming back. | Also register when the app comes to the foreground (`AppState` becomes `active`), and test it. Do this after R-64. |
| R-66 | Non-blocking (fix recommended) | `README.md:55`, `:61`, `:137-147` | Someone who has never seen the app can't follow the test steps from the README alone (AC6). Step 1 says to install the APK, but not where to get it. Building it yourself needs `.env` with the values of the same Supabase project as the web app, and the README doesn't say so. On Windows the build also needs ninja 1.12 or newer according to `project-context.md`; that is missing too. Step 7 leaves out the confirmation after **Start voting**. Line 17 still describes the app only as a PWA. | Link to the APK, for example in a GitHub release, or say how the evaluator gets it. Mention ninja for Windows. Add "and confirm" to step 7. Say in the introduction that there is also an Android app. |
| R-67 | Non-blocking | `supabase/005_start_voting.sql:3` | Running `005` again silently switches the notifications off, because it puts back the old `start_voting`. Its first lines still say that running it again is safe. Reproduced on the temporary Postgres: after running `005` again, the next voting sends nothing. | Add to the comment of `005`: after running this again, also run `010_notifications.sql` again. `006_votes.sql` has the same kind of note. |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — Notification with the group's name, app open, in the background and closed | Met: database checks; M-80 and M-81 on the phone |
| 2 — None for the owner | Met: database checks; M-81 |
| 3 — After a refusal the app works and doesn't ask again | Met: tests; M-82. Allowing it later: see R-65 |
| 4 — The voting starts when sending fails | Met: database checks with `pg_net` missing and with an error |
| 5 — Nothing in the browser or Expo Go | Met: tests and reading |
| 6 — README steps | Partly: the steps work for the developer, but the APK can't be found (R-66) |
| 7 — No service account key | Met for the repository. The APK was not searched again |

**Checks run in this review:** `npx tsc --noEmit` pass; `npx jest` pass (35 suites, 269 tests); the 36 database checks pass. In a temporary copy: the endless registering, online and offline, with and without the suggested change (R-64), and running `005` again (R-67).

Judged by reading only: locks between users, because the temporary Postgres has one connection. The night is locked per group. Two votings that start together can only wait for each other while deleting the same old phones, which is short. If they block each other, the error is caught: the voting starts, but the notification is lost. A cancelled query (time limit) is not caught by `when others`, but nothing here holds a lock long enough to expect that. Switching accounts while registering is safe: the phone is linked to whoever is logged in at the moment of saving, and without a login it is refused. The explanation can appear over a menu that was opened very quickly; it can be closed as usual.

Not checked: a real phone, the real `pg_net`, Expo and Firebase, TalkBack, and `npm run e2e` with the real Supabase. M-75 to M-82 are taken from the developer's report. `.env` and `cypress.env.json` were not opened.

**Recommendation: rework-required** (1 blocking, 3 non-blocking)

**Next action:** fix R-64 with its test and R-65 along with it, build the app again and check that `updated_at` stays the same while the app is open. Then update the README (R-66) and the comment (R-67).

## Story_024 — Open the group from the notification

Reviewed on 2026-12-29 against the uncommitted working tree on top of `8ed3f87` (`git diff` and the new files).

**Files reviewed:** `src/services/pushService.ts`, `pushService.web.ts`, `src/hooks/useNotificationTaps.ts` and their tests, `app/(app)/_layout.tsx`, `__tests__/screens/notificationTap.test.tsx`, `README.md` and the changed ADF documents; for context ADR011 §3, `010_notifications.sql`, the groups, group, voting and login screens, `BottomSheet`, `Dialog`, `authService`, `useAuthStore`, and the source of `expo-notifications`, `expo-modules-core`, `expo-router`, `react-native-screens`, React Native's `Modal` and Supabase's auth library

**Positive signals**
- **No lost taps:** the library keeps the last tap until the app asks for it. A tap while the app starts, or while nobody is logged in, therefore waits.
- **Navigation:** the real router handles the three steps in order, from every page. The same group is opened fresh, so it shows the current night.
- **Group id:** it is only used to open a page. The database still checks who is a member.
- **Platforms:** nothing is loaded in the browser or Expo Go.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-68 | Non-blocking (fix recommended) | `src/hooks/useNotificationTaps.ts:20-22`, `app/(app)/(tabs)/index.tsx:60-64` | The "+" sheet on the groups page stays open after a tap. The groups page is not closed, it stays behind the group. Scenario: a member has the "+" sheet open and taps a notification. The group opens, but the sheet is still marked as open. Reproduced in a temporary Jest test with the real groups page and router: the sheet is still open on the group page and after going back. By reading the Android code of `react-native-screens` and React Native: the sheet disappears once the groups page is covered, and is not shown again after going back. "+" then does nothing, because the app thinks the sheet is already open, until the app has been in the background. That part was not seen on a phone. The summary says that what was open closes; that is not true for this sheet. | Close the sheet when the page loses focus: return `() => setIsSheetOpen(false)` in the existing `useFocusEffect`. Tried in the copy: the sheet closes, and the existing tests of the groups page pass. Add a test, and check once on the phone. |
| R-69 | Non-blocking | `src/services/pushService.ts:112-121` | Only the last tapped notification is remembered, so an older one can open its group again (AC5). Scenario: the app is closed and a tap on notification A starts it. Later, with the app in the background, the member taps B. Android then stops the app to free memory, and the member opens it from the recent apps. Android starts it with the tap that started it first, A. The library passes that on (`ExpoNotificationLifecycleListener.onCreate` doesn't check for this). A is not the last one, so group A opens. Reproduced in Jest for the JavaScript part: A, B, A opens A twice. The Android part is from reading. The harm is small: the wrong page opens once. | Remember the last few ids, for example 10, instead of one. Add the order A, B, A to the test. |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — Opens that group: app closed, in the background or open | Met: tests; M-87. With the "+" sheet open: see R-68 |
| 2 — Voting has ended: the result | Met: the page loads the night again; M-89 |
| 3 — No longer a member: the existing message | Met: `getGroup`; M-89 |
| 4 — Back goes to the groups | Met: tests with the real router; M-87 |
| 5 — The old notification doesn't open the group again | Met for the last notification: tests; M-88. An older one: see R-69 |

**Checks run in this review:** `npx tsc --noEmit` pass. `npx jest`: 287 of 288 tests pass in two shards at the same time. One test of `NotificationPrompt` (Story_023) took longer than 5 seconds; run alone, all 4 tests of that file pass. In a temporary copy: tapping while logged out and then logging in through the real login screen opens the group, also when Supabase reports the login first and the storage needs at least 1 ms. (With a storage that answers at once, the groups open instead; the real storage is never that fast.) Strange ids (`../../login`, `..`, a web address, `?a=b`, `%`) stay inside the app; `..` shows the groups.

Judged by reading only: open dialogs, sheets and menus on the group page close with the page. A vote that is being saved is still sent; only its message is lost. After logging in, the login screen goes to the groups before the phone's storage has answered, so it doesn't replace the opened group. If a tap comes in at the exact moment the app starts listening, it can be handled twice; that only opens the same group again.

Not checked: a real phone, TalkBack, and `npm run e2e`. M-83 and M-87 to M-89 are taken from the developer's report. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 2 non-blocking)

**Next action:** fix R-68 with a test and check it once on the phone. R-69 is small and can go along with it.
