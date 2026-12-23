# Test Results — movie-nights

- **Tester:** testing agent (ADF Core)
- **Date:** 2026-12-23
- **Scope:**
  - Story_015 (uncommitted, after the review fixes), tested on commit `bed6f18` plus the uncommitted changes. Also the existing screens that use the changed `InputField`, `Screen` and `ListRow`.
  - Story_016 (uncommitted, after the review fixes), tested on commit `3fd3755` plus the uncommitted changes. Also the retest of D-6 and D-7, and the existing group, profile and login screens.
- **Defect numbers** continue from `native-foundation/test-results.md` (last used: D-5).

## Result

| Story | Result | Still open |
| --- | --- | --- |
| Story_015 | Pass | Nothing: D-6 and D-7 are fixed and retested, D-8 is accepted |
| Story_016 | Pass with notes | D-9, low |

All acceptance criteria of both stories are met. No blocking defects. This is test evidence, not a release approval.

The sections up to "Still to do (Story_015)" describe the first test of Story_015 and are kept as history. The retest and Story_016 follow after them.

## Kinds of evidence

- **Automated:** a test or command run by the testing agent.
- **Observed:** seen or measured by the testing agent in the web export or the files.
- **Reported:** done by the developer with the real Supabase, TMDB or phone (M-27 to M-31). Not repeated here.

Everything in the browser ran against an imitated Supabase with made-up accounts. Extra tests and deliberate mistakes were done in a copy outside the project.

## Automated checks (Story_015)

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

## Defects (Story_015)

| ID | Severity | Problem | How to reproduce | Proposed fix | Status |
| --- | --- | --- | --- | --- | --- |
| D-6 | Low | If the search function answers successfully but without a film list, the whole app becomes a blank page instead of showing the error. `search-films` itself always sends a list, so this needs a wrong deployment, such as another function under that name | Let `search-films` answer 200 with `{}` or plain text and search for "heat". The error is "Cannot read properties of undefined (reading 'length')" | In `src/services/filmService.ts`, throw the existing message when `data?.films` is not a list, with a test | Fixed, retested on 2026-12-23 |
| D-7 | Low | In the browser, the TMDB link on Profile can get keyboard focus, but Enter and space do nothing. Clicking works. React Native Web leaves Enter on a "link" to the browser, but this is not a real link | On Profile, press Tab until the TMDB block has focus and press Enter | In `FilmSourceNotice.tsx`, make it a real link in the browser, or give it the role `button`. Not tried | Fixed, retested on 2026-12-23 |
| D-8 | Low | Many key presses without any pause give React error 185 ("Maximum update depth exceeded") and one character is lost. The app keeps working and still searches. Happened with 60 and 90 presses, not with 30 or 45, not at 1 ms per key and not when pasting. A person can't type this fast | Send 60 key presses at once to the search field with a script. The invite code field doesn't have this | In `useFilmSearch.ts`, don't set the loading state again when it is already loading. Not tried | Accepted by the developer |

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

## Still to do (Story_015)

| Check | When |
| --- | --- |
| D-6 | Preferably before Story_016, which builds on this list |
| D-7 and a test for the notice on Profile | Small; can go along with D-6 |
| D-8 | Optional |

---

## Retest of D-6 and D-7

| ID | Result | Evidence |
| --- | --- | --- |
| D-6 | Fixed | In the browser, `search-films` answered `{}`, plain text and `null`. Each time the page stayed, with "Searching for films is not possible right now." and "Try again". The unit test fails when the check is removed |
| D-7 | Fixed | In the browser, Tab reaches the TMDB notice and Enter activates it. The website itself was not opened. `films.cy.ts` checks that it is a real link to a new tab |

The two missing tests of Story_015: a missing notice on Profile is now noticed; the 8 second limit for TMDB still has no test.

## Story_016 — Suggest a film for the next night

Tested against an imitated Supabase that runs the project's three SQL files on a temporary Postgres, with made-up accounts and films. "Automated", "Observed" and "Reported" mean the same as above. Reported here are M-33 to M-37.

### Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npx jest` | Pass: 28 suites, 121 tests |
| `npm run e2e` | Pass: 5 specs, 19 of 19 tests, 86 seconds including the web export |
| SQL: the 32 existing temporary checks | Pass |
| SQL: 38 extra temporary checks | 37 pass. The other one, the order of 120 films, failed because the clock of the temporary Postgres only counts whole milliseconds; films added in the same millisecond can swap. Not a defect |
| Extra browser tests (temporary) | Pass, except for D-9 |

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — A group from before has an empty night | Pass | Automated: with 60 existing groups the script left groups, members and profiles exactly the same and gave each group one night. "No films yet." with the button is shown. Reported: M-33 |
| 2 — A picked film appears, also for others | Pass | Automated: in the list right after picking; another member's new film appears when the page returns to the foreground. Reported: M-34 |
| 3 — Fourth film refused, with the reason | Pass | Automated: by the SQL and in the browser. Also after leaving and rejoining |
| 4 — Duplicate refused, with the reason | Pass | Automated: also for a film of someone else. The table itself refuses it too. Reported: M-34 |
| 5 — Nothing for outsiders | Pass | Automated: reading and adding are refused for an outsider, a member who left, a removed member and without login. Reading and changing the tables directly is refused |
| 6 — Gone with the group | Pass | Automated: after deleting the group and after the last member leaves |

### Definition of done

| Point | Result |
| --- | --- |
| Android and browser | Browser tested here; Android only reported (M-34, M-37) |
| Jest and Cypress tests | Present and passing |
| 360, 384 and 412 px | Pass: no sideways scrolling, buttons and film rows at least 48 px high |
| Labels for screen readers | Film rows in the search are buttons and the refusal is an alert. TalkBack was not tried on the new parts |
| SQL named, existing data kept | Pass |

### Also tried

| Situation | Result |
| --- | --- |
| Running the script a second time | Stops at once with "already exists"; nothing changes |
| Odd input for the functions: nothing, no id, a too large number, an id that isn't one | Refused. A poster address that is not a TMDB file name is dropped |
| Night in the voting or finished phase | Readable, new films are refused |
| Member removed while the page is open | "You are not a member of this group." above the films that were already loaded; adding is refused. After rejoining it works again and the limit still counts the earlier films |
| Group deleted while the page is open | A message, and Back goes to the groups |
| Changed name | The new name is next to the films after returning to the page |
| Transferring ownership, the owner leaving, renaming, a new code | The films stay |
| Clicking three times quickly with the mouse | One request, one film |
| Lost connection while adding | A readable message; picking it again works. If the film had been stored after all, the second time says it is already in the list |
| Going back while a film is being added | No jump to another page and no late message |
| Opening `/group/<id>` and `/group/<id>/suggest` directly, and refreshing | Works; after adding, the group opens and Back goes to the groups |
| The same with an unknown or invalid id | The group page says it doesn't exist, without a suggest button. On the search page adding is refused (see the notes) |
| The same without login | Goes to the login screen; no night is requested |
| Foreground without a connection | The films and members stay with one message, which disappears when it works again |
| Error 500 with HTML | The general message; "Try again" works |
| 60 films, 40 members, names of 70 to 80 and titles of about 300 characters | Films and names are cut off with "…"; everything can be reached |
| Keyboard only | Tab and Enter reach the button and add a film; the focus is visible |

### Regression

- Login, logging out, starting and joining a group and changing the name still work (the existing browser tests).
- Renaming, a new code, transferring ownership, removing a member, deleting, and leaving as the last member still work in the browser.

### Can the tests fail?

| Mistake, in a copy | Result |
| --- | --- |
| 24 mistakes in the app, one at a time | Unit tests noticed 21. Not noticed: pull to refresh doesn't load the night, a group without a connection says "does not exist", and the button "Suggest a film" does nothing. `suggest.cy.ts` uses that button |
| 6 mistakes in the SQL: no limit, no duplicate check, reading without membership, adding without membership, open tables, no night for a new group | `suggest.cy.ts` noticed all 6 |

### Defect

| ID | Severity | Problem | How to reproduce | Proposed fix | Status |
| --- | --- | --- | --- | --- | --- |
| D-9 | Low | An unexpected but successful answer from `get_movie_night` breaks the group page, like D-6. Without a list of films the whole app becomes a blank page. With `null` it keeps loading, without an error or "Try again"; films that were already shown disappear. The current SQL only gives `null` for a group without a night, which the trigger prevents. A mistake in a later script could cause it | Let `get_movie_night` answer 200 with `{}` or `null` and open a group. For `{}` the error is "Cannot read properties of undefined (reading 'length')". Or delete the row in `movie_nights` in a test database: the answer is `null` | In `src/services/movieNightService.ts`, throw the general message when `data?.films` is not a list, with a test. No SQL needed. Not tried | Open |

### Missing tests

- That pull to refresh loads the night: in `group.test.tsx`, let the second answer hold another film and expect it after pulling down.
- That `getGroup` gives the general message without a connection.

### Notes, no defects

- Returning to the page refreshes only the night. The member list, including changed names and a new owner, is refreshed by pulling down or opening the group again. The story asks no more.
- Without a connection, loading the group takes 7 seconds to fail, because the Supabase library tries again by itself. The message for the night appears at once. So the spinner of pull to refresh probably stays about 7 seconds in airplane mode.
- Adding a film on `/group/<invalid id>/suggest` says to check the connection. This needs a wrong address typed by hand.
- With many films the button and the members are far down: with 60 films about 8000 px.
- The database accepts a title of only tabs or line breaks, and a negative film number. This needs a request outside the app, by a member.
- Four clicks from a script within one instant stored two films. Real mouse clicks did not.

### What was not tested here

- **Two members at the same moment.** The temporary Postgres has one connection, so this was not executed. From reading: `suggest_film` locks the night before it checks the phase, the duplicate and the limit, and each check after the lock sees what the other one stored. The table also refuses a film twice. A member who is removed at that very moment could still add one film; harmless.
- The real Supabase, its rights and TMDB. Only M-33 to M-36 cover these.
- Android: pull to refresh, the keyboard, the back gesture, TalkBack and tapping quickly. Only M-34 and M-37 cover a part. D-9 was not tried on Android.
- The deployed website, because the changes are not pushed.
- `npm run e2e` may have loaded a poster from TMDB's image server, but did not contact the TMDB API.

### Still to do

| Check | When |
| --- | --- |
| D-9 and the two missing tests | Preferably before Story_017, which builds on this night |
