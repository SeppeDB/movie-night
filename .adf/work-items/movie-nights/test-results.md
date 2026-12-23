# Test Results — movie-nights

- **Tester:** testing agent (ADF Core)
- **Date:** 2026-12-23
- **Scope:** Story_015 (uncommitted, after the review fixes), tested on commit `bed6f18` plus the uncommitted changes. Also the existing screens that use the changed `InputField`, `Screen` and `ListRow`.
- **Defect numbers** continue from `native-foundation/test-results.md` (last used: D-5).

## Result

| Story | Result | Still open |
| --- | --- | --- |
| Story_015 | Pass with notes | D-6, D-7 and D-8, all low |

All seven acceptance criteria are met. No blocking defects. This is test evidence, not a release approval.

## Kinds of evidence

- **Automated:** a test or command run by the testing agent.
- **Observed:** seen or measured by the testing agent in the web export or the files.
- **Reported:** done by the developer with the real Supabase, TMDB or phone (M-27 to M-31). Not repeated here.

Everything in the browser ran against an imitated Supabase with made-up accounts. Extra tests and deliberate mistakes were done in a copy outside the project.

## Automated checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npx tsc --noEmit -p cypress` | Pass |
| `npx jest` | Pass: 23 suites, 95 tests |
| `npm run e2e` | Pass: 4 specs, 13 of 13 tests, 69 seconds including the web export |
| 32 extra Jest tests (temporary) | Pass |
| Extra browser tests (temporary) | Pass, except for D-6, D-7 and D-8 |

## Story_015 — Find a film

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — Films appear after at least 2 characters and a pause | Pass | Automated: fast typing sends one search, 1 character sends none, a late answer never replaces a newer one. Observed: poster, title and year. Reported: M-27 with real films |
| 2 — Missing poster or year | Pass | Automated and observed: film icon for a missing or broken poster, no "null" for a missing year, long titles end in "…" after two lines |
| 3 — Nothing found | Pass | Automated: "No films found." |
| 4 — Error with a way to try again | Pass | Automated: for an answer 401, 500 and 502 and for no network, "Try again" is shown and works. The function answers 502 when TMDB refuses, times out or sends something unusable. Reported: M-31. See D-6 for an unexpected answer of the function itself |
| 5 — Refused without login | Pass | Automated: the function asks for a logged-in user, and the browser test expects a refusal with only the public key. Reported: M-30, the only proof for the real function |
| 6 — TMDB logo and notice on Profile | Pass | Observed at 360, 384 and 412 px, with the right proportions. Reported: M-27 |
| 7 — Label is read, placeholder contrast at least 4.5:1 | Pass | Automated: contrast test for the page and the bottom sheet. Observed: the fields for logging in, signing up, the profile, starting and joining a group, renaming and searching all have a label. Reported: M-29 |

**Token (C-10):** no token-like text in the web builds, the source files or the Git history. The builds contain neither `TMDB_TOKEN` nor the address of the TMDB API. `.env` was not opened, and the real token is not known here, so it was not searched for literally.

### Also tried

| Situation | Result |
| --- | --- |
| Clearing the field before or during a search | Nothing is sent or shown afterwards |
| Special characters (`<b>`, `&`, `é`, `東京`, an emoji, `{x}`, `\`) | Sent unchanged; titles with HTML are shown as plain text |
| 120 characters typed, 300 pasted | Stops at 100, one search |
| TMDB sends no results field, `null`, HTML, or status 404, 429, 500 or 503 | The function answers 502, without details |
| Leaving during a search | The group page shows; no error; the field is empty the next time |
| Opening `/group/<id>/suggest` directly | Works, also after a refresh. Back goes to Groups, not to the group |
| The same without login | Goes to the login screen, no search is sent |
| Keyboard only | The field, Back and "Try again" work; the TMDB link does not (D-7) |
| 360, 384 and 412 px | No sideways scrolling; the field, Back, "Find a film" and "Try again" are at least 48 px high |

### Regression

- Login (also with Enter and a wrong password), logging out, starting and joining a group, and changing the name still work.
- Messages for an empty and a too long name still appear.
- Long group and member names stay on one line at 360 and 412 px.

### Can the tests fail?

| Mistake | Result |
| --- | --- |
| 19 mistakes in the function, search, screens and components, one at a time | Unit tests noticed 17. Not noticed: no time limit for TMDB, and the TMDB notice missing from Profile |
| The app calls a function that doesn't exist | Noticed by `films.cy.ts` |
| The message for no results is different | Noticed by `films.cy.ts` |
| The function accepts the public key without a login | Noticed by `films.cy.ts` |

The test group was removed after each failed run of the first two.

## Defects

| ID | Severity | Problem | How to reproduce | Proposed fix | Status |
| --- | --- | --- | --- | --- | --- |
| D-6 | Low | If the search function answers successfully but without a film list, the whole app becomes a blank page instead of showing the error. `search-films` itself always sends a list, so this needs a wrong deployment, such as another function under that name | Let `search-films` answer 200 with `{}` or plain text and search for "heat". The error is "Cannot read properties of undefined (reading 'length')" | In `src/services/filmService.ts`, throw the existing message when `data?.films` is not a list, with a test | Open |
| D-7 | Low | In the browser, the TMDB link on Profile can get keyboard focus, but Enter and space do nothing. Clicking works. React Native Web leaves Enter on a "link" to the browser, but this is not a real link | On Profile, press Tab until the TMDB block has focus and press Enter | In `FilmSourceNotice.tsx`, make it a real link in the browser, or give it the role `button`. Not tried | Open |
| D-8 | Low | Many key presses without any pause give React error 185 ("Maximum update depth exceeded") and one character is lost. The app keeps working and still searches. Happened with 60 and 90 presses, not with 30 or 45, not at 1 ms per key and not when pasting. A person can't type this fast | Send 60 key presses at once to the search field with a script. The invite code field doesn't have this | In `useFilmSearch.ts`, don't set the loading state again when it is already loading. Not tried | Open; can be accepted |

## Missing tests

- That the TMDB notice is on the Profile tab (AC6). The component has a test, its place on the page does not. One line in `profile.cy.ts` would do.
- That the function stops waiting for TMDB after 8 seconds.

## Notes, no defects

- After "Try again" with the keyboard, focus goes back to the top of the page.
- Results and errors are not announced by a screen reader when they appear. No criterion asks for it; useful for Story_029.
- Without a network it takes about 2.5 seconds before the error appears.

## What was not tested here

- The real function, its login check, TMDB and the real film data. Only M-27, M-28 and M-30 cover these.
- Android: the keyboard, TalkBack and the look on the phone. Only M-27, M-29 and M-31 cover these. D-6 and D-8 were not tried on Android.
- The deployed website, because the changes are not pushed.
- `npm run e2e` loads two posters. The imitation uses poster addresses at TMDB's image server, so those runs may have contacted that server, but not the TMDB API.

## Still to do

| Check | When |
| --- | --- |
| D-6 | Preferably before Story_016, which builds on this list |
| D-7 and a test for the notice on Profile | Small; can go along with D-6 |
| D-8 | Optional |
