# Test Results — movie-nights

- **Tester:** testing agent (ADF Core)
- **Date:** 2026-12-23, Story_026 on 2026-12-24, Story_017 on 2026-12-27, Story_018 to Story_022 on 2026-12-28, Story_023 and Story_024 on 2026-12-29
- **Scope:**
  - Story_015 (uncommitted, after the review fixes), tested on commit `bed6f18` plus the uncommitted changes. Also the existing screens that use the changed `InputField`, `Screen` and `ListRow`.
  - Story_016 (uncommitted, after the review fixes), tested on commit `3fd3755` plus the uncommitted changes. Also the retest of D-6 and D-7, and the existing group, profile and login screens.
  - Story_026 (uncommitted, after the review fixes), tested on commit `382709e` plus the uncommitted changes. Also the retest of D-9, and the existing group, profile and login screens.
  - Story_017 (uncommitted, after the review fixes), tested on commit `f05b65e` plus the uncommitted changes.
  - Story_018 (uncommitted, after the fixes of R-47, R-48, R-49 and R-51), tested on commit `be3662a` plus the uncommitted changes.
  - Story_019 (uncommitted, after the fixes of R-52 to R-55), tested on commit `1cf58dd` plus the uncommitted changes.
  - Story_020 (uncommitted, after the fixes of R-56 and R-57), tested on commit `02118e5` plus the uncommitted changes.
  - Story_021 (uncommitted, after the fixes of R-58 and R-59), tested on commit `f028378` plus the uncommitted changes.
  - Story_022 (uncommitted, after the fixes of R-60 to R-63), tested on commit `edb2485` plus the uncommitted changes.
  - Story_023 (uncommitted, after the fixes of R-64 to R-67), tested on commit `2a1c4a7` plus the uncommitted changes.
  - Story_024 (uncommitted, after the fixes of R-68 and R-69), tested on commit `8ed3f87` plus the uncommitted changes.
- **Defect numbers** continue from `native-foundation/test-results.md` (last used: D-5).

## Result

| Story | Result | Still open |
| --- | --- | --- |
| Story_015 | Pass | Nothing: D-6 and D-7 are fixed and retested, D-8 is accepted |
| Story_016 | Pass | Nothing: D-9 is fixed and retested |
| Story_026 | Pass with notes | D-12 (low), moved to Story_006. D-10 and D-11 were fixed before commit `f05b65e`: checked in the code and its unit tests, not tried again in the browser |
| Story_017 | Pass | Nothing |
| Story_018 | Pass with notes | Nothing: D-13 and D-14 are fixed after this test, see `development-summary.md` |
| Story_019 | Pass | Nothing |
| Story_020 | Pass | Nothing |
| Story_021 | Pass | Nothing |
| Story_022 | Fail | D-15 (high), D-16 (high), D-17 (medium). Fixed after this test, see `development-summary.md`; not tested again by the testing agent |
| Story_023 | Pass | Nothing. M-83 (the loop of R-64 on a real phone) passed, reported by the developer |
| Story_024 | Pass with notes | M-90 (the "+" sheet on a real phone), with the next Android build. One unit test of Story_023 failed on its time limit here |

All acceptance criteria of the first eight stories are met in code and browser; TalkBack is still M-49 for Story_018, M-56 for Story_019, M-63 for Story_020 and M-68 for Story_021. No blocking defects in those stories. Story_022 doesn't meet AC1 and AC2 with touch in the tested browser: fix D-15 to D-17 before committing. Story_023 meets its acceptance criteria. This is test evidence, not a release approval.

The sections up to "Still to do (Story_015)" describe the first test of Story_015 and are kept as history. The retests, Story_016, Story_026, Story_017, Story_018, Story_019, Story_020, Story_021, Story_022 and Story_023 follow after them.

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
| D-9 | Low | An unexpected but successful answer from `get_movie_night` breaks the group page, like D-6. Without a list of films the whole app becomes a blank page. With `null` it keeps loading, without an error or "Try again"; films that were already shown disappear. The current SQL only gives `null` for a group without a night, which the trigger prevents. A mistake in a later script could cause it | Let `get_movie_night` answer 200 with `{}` or `null` and open a group. For `{}` the error is "Cannot read properties of undefined (reading 'length')". Or delete the row in `movie_nights` in a test database: the answer is `null` | In `src/services/movieNightService.ts`, throw the general message when `data?.films` is not a list, with a test. No SQL needed. Not tried | Fixed, retested on 2026-12-24 |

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

---

## Retest of D-9

| ID | Result | Evidence |
| --- | --- | --- |
| D-9 | Fixed | In the browser, `get_movie_night` answered `{}`, `null`, plain text and `{"films": null}`. Films that were already shown stay, with the general message above them. When nothing was loaded yet, the message and "Try again" are shown, the members stay visible, and trying again works. The unit test fails when the check is removed |

The two missing tests of Story_016 are there now.

## Story_026 — Remove a suggested film

Tested against the imitated Supabase that runs the project's four SQL files on a temporary Postgres, with made-up accounts and films. "Automated", "Observed" and "Reported" mean the same as above. Reported here are M-38 to M-42.

### Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npx jest` | Pass: 29 suites, 138 tests |
| `npm run e2e` | Pass: 5 specs, 21 of 21 tests |
| SQL: the 32 checks of Story_016 and 23 of Story_026 | Pass |
| SQL: 11 situations with two users at the same moment, and a 15 second load test | Pass, on a separate temporary PostgreSQL 18 with real parallel connections |
| Extra browser tests (temporary) | Pass, except for D-10, D-11 and D-12 |

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — Own film disappears, another can be suggested | Pass | Automated: at the limit of 3, removing one makes room for exactly one more. Removing the last film shows "No films yet.". Reported: M-39 |
| 2 — No option for someone else's film, direct request refused | Pass | Automated: a member only gets a bin on their own films; a direct request gets "You can only remove your own films.". Outsiders, someone who left, a removed member and requests without login are refused too |
| 3 — Owner removes any film | Pass | Automated: the film is gone from the database, so for everyone. Also for a film of a deleted account |
| 4 — Refused once voting has started | Pass | Automated: by the SQL in both later phases. In the browser, voting was started in the test database while the dialog was open: "Films can't be removed anymore." and the bins disappear |

### Test scenario and definition of done

| Point | Result |
| --- | --- |
| Component test: the option is shown only to the right people | Present; it fails when the rule is broken |
| Android and browser | Browser tested here; Android only reported (M-39, M-42) |
| Jest and Cypress tests | Present and passing |
| 360, 384 and 412 px | Pass: no sideways scrolling, bins at least 48 × 48, long titles are cut off with "…" in the list and shown in full in the dialog |
| Labels for screen readers | Each bin is a button named "Remove" with the title, and is not inside another button. Poster and initials are hidden. Reported: M-42 |
| SQL named, existing data kept | Pass: running the script twice more changed nothing. Reported: M-38 |

### Also tried

| Situation | Result |
| --- | --- |
| Someone else already removed the film | "This film is no longer in the list." and the list is updated |
| Ownership transferred while the page is open | The old owner is refused, but keeps the bins: D-11. The new owner can remove their own film, and gets the other bins after opening the page again |
| Removed from the group while the dialog is open | Refused with "You are not a member of this group."; nothing is removed and the group is gone from the Groups tab |
| Group deleted while the dialog is open | "This film is no longer in the list."; above the old list it says you are not a member |
| No connection, or error 500, while removing | The dialog closes, the general message is shown and the list stays. Trying again works |
| Removed, but the answer got lost | The general message, but the list is updated and right |
| Removed, but reloading fails | "A was removed" with an error above the old list. Removing it again says it is no longer in the list, and updates the list |
| No answer at all | The dialog stays locked: D-12 |
| Three quick real mouse clicks on Remove | One request, one message |
| Double click on the bin | Nothing is removed. The second click lands outside the dialog and closes it |
| Cancel, the backdrop and Escape | Close the dialog when nothing is going on; ignored while removing |
| Leaving with the browser's Back while removing | No jump to another page and no late message; the list is right afterwards |
| Titles with quotes, HTML, backslashes, Japanese and an emoji | Shown as plain text in the dialog and the message |
| Title of 191 characters, about the longest real one | The whole dialog fits, also at 360 × 640 |
| Keyboard only | Tab and Enter reach the bin and both buttons, the focus stays in the dialog and is visible. After Escape it is back on the bin |

### Two actions at the same moment

Executed on a PostgreSQL 18 that was already installed on this computer, with its own temporary data folder and port. The existing database on this computer was not used.

- The same film removed twice: the second waits and gets "This film is no longer in the list.".
- Voting starts first: the removal waits and is refused. Removing first: starting the vote waits.
- At the limit, removing and then suggesting: the suggestion waits and is accepted.
- Someone else suggests the same film during the removal: accepted afterwards.
- Deleting the group at the same moment, in both orders: a clear message or a normal end.
- About 53,800 random actions over 10 connections (removing, suggesting, transferring, leaving, deleting): no deadlock, and never more than 3 films per member.
- Without the lock, in a copy, a film was removed although voting had started. So the lock is needed and this test can fail.

### Regression

- Login, logging out, the profile, starting and joining a group, searching and suggesting still work (the existing browser tests).
- Leaving, deleting, transferring and removing a member still work. For all four, Cancel is ignored while busy. Closing without doing anything was tried for leaving and transferring. Deleting without a connection closes the dialog, and works afterwards.
- Member rows open their sheet for the owner. The groups list and the search results are still buttons and work with Enter.

### Can the tests fail?

| Mistake, in a copy | Result |
| --- | --- |
| 30 mistakes in the app, one at a time | Unit tests noticed 20. See "Missing tests" for the other 10 |
| 6 mistakes in the SQL: anyone may remove, the owner may not, nothing is removed, also while voting, without membership, without login | The temporary SQL checks noticed all 6. `suggest.cy.ts` was run with the first 3 and noticed them |

### Defects

| ID | Severity | Problem | How to reproduce | Proposed fix | Status |
| --- | --- | --- | --- | --- | --- |
| D-10 | Low | After removing a member or transferring the group, the page stays busy until the members are reloaded, although the dialog is already closed. A dialog opened in that time shows a spinner and can't be closed. Without a connection this took 6.4 seconds. Before the fix of R-42, Cancel still worked here | As owner, let loading the group fail or be slow, remove a member, and directly tap the bin of a film. Tap Cancel: nothing happens | In `app/(app)/group/[id].tsx`, don't wait for `load()` after these two actions (`load();` instead of `await load();`). Tried in a copy: Cancel works and the existing screen tests pass | Open |
| D-11 | Low | After ownership was transferred elsewhere, the old owner keeps the bins on all films. Each attempt is refused with "You can only remove your own films.", but the bins stay until the page is pulled down or opened again. Nothing is removed | Open a group as owner. Transfer it on another device. Remove a film of someone else, and look at the list after the refusal | In the same file, call `refresh()` instead of `reloadNight()` after a refused removal, so the owner is loaded again too. Tried in a copy: only the own film keeps its bin | Open |
| D-12 | Low | When the server never answers, the dialog stays locked: Cancel, the backdrop and Escape do nothing. The app has no time limit of its own. In the browser, Back still leaves the page. On Android the back button uses the same function, so probably only restarting the app helps; not tried on a phone | Let `remove_suggestion` never answer and confirm. After 25 seconds and Cancel, the dialog was still open | Give requests a time limit, for example 15 seconds in `src/services/api.ts`, so the existing error message appears. Not tried | Open |

### Missing tests

None of these is broken now; the unit tests don't notice it when they break.

- After a refused removal the dialog closes and the page is no longer busy. This is the most useful one to add.
- Cancel closes the dialog when nothing is going on. The existing test only checks that nothing is removed.
- The hint "You can suggest another film instead." only appears for your own film.
- Leaving, deleting, transferring and removing a member. The browser tests only delete or leave while cleaning up; transferring and removing a member have no test at all.
- "you" on your own member row, and that a plain row is read as one item.

### Notes, no defects

- Two clicks from a script within one instant send two requests, and the message then says the film is no longer in the list. Real mouse clicks did not do this.
- A made-up title of 300 wide letters pushes both buttons of the dialog off the screen, because it doesn't scroll. With 300 normal characters only the edge of Cancel falls off, at 360 × 640. Real titles are shorter.
- When a dialog opens with the keyboard, the focus starts on the invisible "Close" behind it. After removing a film it goes back to the top of the page. The first was already so.
- Deleting a group without a connection shows "TypeError: Failed to fetch". Known as D-2, planned for Story_006/007.

### What was not tested here

- The real Supabase and its rights. Only M-38 and M-41 cover these.
- Android: tapping quickly, the back button while busy, no connection, and TalkBack. Only M-39 and M-42 cover a part.
- Voting started by the app itself: that comes with Story_017.
- The deployed website, because the changes are not pushed.
- `npm run e2e` may have loaded a poster from TMDB's image server, but did not contact the TMDB API.

### Still to do

| Check | When |
| --- | --- |
| D-10 and D-11 | Preferably before committing: one or two words each, already tried in a copy |
| D-12 | Can wait; fits with Story_006/007, about working offline |
| The missing test for a refused removal | Together with D-10 and D-11 |
| Android back button while removing | Once, on the phone |

---

## Story_017 — Start the voting

- **Date:** 2026-12-27
- **Scope:** uncommitted, after the review fixes, tested on commit `f05b65e` plus the uncommitted changes.
- **Result:** Pass. All five acceptance criteria are met, and there are no new defects. This is test evidence, not a release approval.

Tested against the imitated Supabase that runs the project's five SQL files on a temporary Postgres, with made-up accounts and films. "Automated", "Observed" and "Reported" mean the same as above. Reported here are M-43 to M-45.

### Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npx jest` | Pass: 29 suites, 160 tests |
| `voting.cy.ts` on a new build of the current code | Pass: 5 of 5 |
| All browser tests (`npm run e2e`) | Not run again here. The main session reports 26 of 26 on this app code; only a text in the dialog changed since |
| SQL: the 21 checks of Story_017 | Pass |
| SQL: 19 situations with two users at the same moment, and a 40 second load test | Pass, on a separate temporary PostgreSQL 18 with real parallel connections |
| Extra browser tests (temporary) | Pass: 26 situations. One first failed on Escape; that was the moment of pressing, see the notes |

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — Owner starts and confirms, others see it | Pass | Automated: a member with the page open sees it after returning to the foreground and after reloading. Someone who just became owner can start too. Reported: M-44 |
| 2 — Fewer than 2 films: not possible, and it says how many are needed | Pass | Automated: with 0 and 1 film the text is shown instead of the button. It comes back when the second film is removed. A direct request is refused |
| 3 — No button for members, direct request refused | Pass | Automated: also for an outsider who owns another group, a former owner and without login |
| 4 — Adding a film is refused, the page shows the voting | Pass | Automated, as one flow: a member is on the search screen, the owner starts, the member picks a film and gets "This night is no longer open for new films.". After Back, in the app and in the browser, the group page shows the voting without buttons, and the list is unchanged |
| 5 — Starts only once | Pass | Automated: two requests at the same moment, three quick real mouse clicks (one request), and an outdated page: "The voting has already started." and the page shows the voting |

### Business rules, test scenarios and definition of done

| Point | Result |
| --- | --- |
| BR-START-001, only the owner | Pass: AC3 and the situations below |
| BR-START-002, at least 2 films | Pass: also when a film is removed at the same moment |
| INV-SUGGEST-002, films don't change after the start | Pass: also under load |
| Component test: owner and member, with 0, 1 and 2 films | Present; it fails when a rule is broken |
| Browser test: start as owner, see it as member | Present and passing |
| Someone who just lost ownership | Present as unit test. Also tried in the browser: refused, the button and the bins on films of others disappear, nothing is started |
| 360, 384 and 412 px | Pass: no sideways scrolling, the button is 56 px high, the dialog fits, also with a long title in the list |
| Keyboard | Tab and Enter reach the button and start the voting |
| SQL named, existing data kept | Pass: running it again before, during and after a start changes nothing. Reported: M-43 |

### Two actions at the same moment

Executed on the PostgreSQL 18 that is installed on this computer, with its own temporary data folder and port. The existing database on this computer was not used.

| Situation | Result |
| --- | --- |
| Starting twice | The second waits, then "The voting has already started." |
| Starting, then adding or removing a film | The film request waits and is refused |
| Adding the second film, then starting | The start waits and is accepted |
| Removing one of 2 films, then starting | The start waits and is refused: "You need at least 2 films to start voting." With 3 films it is accepted |
| Ownership is transferred, or the owner leaves, while the start waits | Refused: "Only the owner of this group can do that." |
| The transfer isn't finished yet when the start comes | The old owner can still start, the new owner not yet. That is as if the start came first |
| Starting while a member leaves or is removed, or while the owner transfers or leaves just after | Nobody waits, both succeed |
| Deleting the group, or the last member leaving, then starting | The start waits, then "This movie night no longer exists." |
| Starting, then deleting the group | The delete waits, then everything is gone |

- **Load test:** about 54,800 random actions over 20 connections (starting, suggesting, removing, transferring, leaving, removing a member, joining, creating and deleting groups). 1,032 votings started, each once and with 2 to 6 films. No film changed afterwards. No deadlock.
- **Can this test fail?** Yes. Without the lock in `start_voting`, in a copy, 45 nights started more than once and 22 with fewer than 2 films. Without the lock in `remove_suggestion`, films changed after the start in 97 nights.

### Also tried

| Situation | Result |
| --- | --- |
| No connection, or error 500, while starting | The dialog closes, the general message is shown, nothing is started. Trying again works |
| Started, but the answer got lost | The general message, but the page shows the voting |
| Started, but reloading fails | See the notes |
| Slow answer: Cancel, the backdrop and Escape | Ignored while busy; one request, one message |
| Cancel, the backdrop and Escape when nothing is going on | Close the dialog, nothing is sent |
| An older slow answer arrives after the start | The buttons don't come back |
| Leaving with the browser's Back while starting | No jump to another page and no late message; the group shows the voting afterwards |
| Started on another device while the dialog is open, also when the page reloads behind it | "The voting has already started." and the page shows the voting |
| Film removed elsewhere while the dialog is open, one left | Refused with the reason; the button makes way for the text |
| Group deleted, or removed from the group, while the dialog is open | Refused with a clear message; the old list stays with "This group does not exist, or you are not a member." |
| Double click on "Start voting" | Only opens the dialog |
| Owner leaves during the voting | The member becomes owner, sees the voting, and can delete the group |

### Can the tests fail?

| Mistake, in a copy | Result |
| --- | --- |
| 23 mistakes in the app, one at a time | Unit tests noticed 22. Not noticed: the warning in the dialog is missing |
| 5 mistakes in the SQL: no owner check, no minimum, no check that it already started, the phase doesn't change, suggesting stays possible | `voting.cy.ts` noticed all 5 |

### Defects

None.

### Missing tests

- That the dialog warns that films can't be added or removed afterwards. One line in `group.test.tsx`; analysis §3.3 gives this as the reason for asking.
- Optional: AC4 as one flow. `voting.cy.ts` opens the search page after the voting has started and stops at the refusal. Going back to the group page and expecting the voting would complete it.
- No test in the project notices a missing lock. `voting.cy.ts` can't do this, because it sends one request at a time. Repeat the test with parallel connections when a function that changes a night is changed.

### Notes, no defects

- When starting works but reloading fails, the message says "Voting has started" while the page still shows the old list, with "Start voting", the bins and the general error above it. Tapping again says it has already started and repairs the page. Removing a film does the same.
- When the page returns to the foreground just during that reload, "Voting has started" can appear a moment before the page shows it. This needed an answer that was slowed down by 2 seconds.
- A dialog ignores Escape until its opening animation is done, in this test 0.3 to 0.6 seconds. This comes from React Native Web and is the same for removing a film.
- A former member keeps seeing the old page, including "Start voting", with an error above it, until they leave the page. Starting the voting there was refused.

### Test assumption

- **TA-13:** the PostgreSQL 18 used here handles locks the same way as the version Supabase uses. That version was not checked.

### What was not tested here

- The real Supabase and its rights. Only M-43 and M-45 cover these.
- Android and TalkBack. These are part of the later device test run (M-44).
- Judged by reading only: that the app has no other way to change a night's films after the start. The tables can only be reached through the functions.
- The deployed website, because the changes are not pushed.

### Still to do

| Check | When |
| --- | --- |
| The test for the warning in the dialog | Small; can go along with this commit |
| M-44 on the phone, with TalkBack | In the device test run |

---

## Story_018 — Vote yes or no on each film

- **Date:** 2026-12-28
- **Scope:** uncommitted, after the fixes of R-47, R-48, R-49 and R-51, tested on commit `be3662a` plus the uncommitted changes.
- **Result:** Pass with notes. All six acceptance criteria are met in code and browser; TalkBack itself is still M-49. Two low defects: one in a test (D-13), one on the screen (D-14). This is test evidence, not a release approval.

Tested against the imitated Supabase that runs the project's six SQL files on a temporary Postgres, with made-up accounts and films. "Automated", "Observed" and "Reported" mean the same as above. Reported here are M-46, M-47, M-48 and M-50.

### Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npx jest` | Pass: 30 suites, 181 tests |
| All browser tests, on a new build of the current code, run from a copy | Pass: 6 files, 30 tests |
| SQL on the temporary Postgres: 32 + 23 + 21 earlier checks and 28 for Story_018 | Pass |
| SQL: 21 situations with two users at the same moment, and a 40 second load test | Pass, on a separate temporary PostgreSQL 18 with real parallel connections |
| Extra browser tests (temporary) | Pass: 29 situations. Several first failed because of the test itself (see D-13 and the notes) and passed after correcting it |

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — Vote saved, next film appears | Pass | Automated: yes and no are both saved as given, checked in the database. Reported: M-47 |
| 2 — Only the remaining films later | Pass | Automated: after Back, after reloading and when the address is opened directly |
| 3 — Done, and how many members have finished | Pass | Automated: also when loading the progress fails, with "Try again", and when the other member has left ("1 of 1 member") |
| 4 — A vote that can't be saved keeps the film and tells the member | Pass, see D-14 | Automated: no connection, error 500, voting ended, group deleted, removed from the group |
| 5 — No access to the votes of others | Pass | Automated: reading, adding, changing and deleting directly are refused, with and without login. The answer only has your own votes and two numbers |
| 6 — Screen reader | Pass in code and browser | Observed: the film and "You're done." are polite live regions, the buttons are called "No" and "Yes". TalkBack is M-49 |

### Business rules, test scenarios and definition of done

| Point | Result |
| --- | --- |
| BR-VOTE-001, yes or no, no skipping | Pass: an empty choice is refused, and there is no skip button |
| BR-VOTE-003, also your own films | Pass: votes on own films are accepted (SQL checks) |
| BR-VOTE-004, votes stay secret | Pass: AC5, also while someone is voting |
| INV-VOTE-001, one vote per film | Pass: also at the same instant and under load |
| Component tests: next film, last film, saving fails | Present |
| Component test: a long synopsis scrolls | Not a component test; tried in the browser below |
| Browser test: vote on a part, leave, return, finish | Present and passing |
| Outside the group; votes of others | Present and passing |
| SQL can be run again | Pass: twice, also with votes and during a vote; the votes stay the same |

### Two actions at the same moment

Executed on the PostgreSQL 18 on this computer, with its own temporary data folder and port. The existing database was not used.

| Situation | Result |
| --- | --- |
| Two members vote on the same film | The second waits, both are saved |
| The same member twice, yes and yes, or yes and no | The second waits, then "You already voted on this film." The first vote stays |
| Reading the night during a vote | Doesn't wait, and doesn't show the unfinished vote |
| Voting, then leaving or being removed | Nobody waits, both succeed; the member no longer counts |
| Removed while the vote waits | "You are not a member of this group." |
| Leaving isn't finished yet when the vote comes | The vote is saved, but doesn't count, because the member is gone |
| Voting, then deleting the group | The delete waits, then everything is gone |
| Deleting the group, then voting | The vote waits, then "This film is no longer in the list." |
| Ownership transferred, or the owner leaves, around a vote | Nobody waits, all succeed |
| Voting before the start | "The voting hasn't started yet." |
| Starting, then voting | The vote waits and is accepted |
| Voting, then starting again | The start waits, then "The voting has already started." |
| The voting ends (set by hand), then a vote | The vote waits, then "The voting has ended." |
| Running `006_votes.sql` again during a vote, and the other way round | One waits for the other, the vote is kept |

- **Load test:** about 71,000 random actions over 20 connections. 5,847 votes were accepted: none twice, none lost, none after the end. The progress and your own votes were right in all 45 answers checked afterwards. No deadlock.
- **Can this test fail?** Yes. Without the lock in `cast_vote`, in a copy, votes arrived after the end in 152 nights, and 374 votes failed with a technical error. The primary key still prevented double votes.

### Also tried

| Situation | Result |
| --- | --- |
| Vote saved, answer lost (R-47), also on the last film | Next film or "You're done.", no message, one vote |
| Answer lost and reloading fails too | The film stays with the general message. The same choice again: next film, no new message. The other choice: "You already voted on this film.", then the next film. The first vote stays |
| The same, then the app returns to the foreground | The next film appears by itself |
| Double tap, 20 to 300 ms apart (R-48), also after a refusal or a lost answer | One vote, one request |
| Double tap on "Vote" on the group page | Can't hit a vote button: at 360 × 640 they are more than 200 px apart |
| Leaving while saving, with the back arrow or the browser's Back | The vote is saved, no late message, no jump to another page |
| App returns to the foreground while saving | The next film appears early; taps on it are ignored until the vote is saved |
| An older slow answer arrives after a vote | The film doesn't come back |
| Voting ended in the meantime | The reason, then "There is no voting right now." |
| Group deleted, or removed from the group | The reason; the film stays until you go back |
| Removed and joined again | Your earlier votes still count, you continue with the rest |
| 360 × 640, 384 × 832 and 412 × 915, with long titles, 1,900 characters of synopsis, no poster, no year, no synopsis | No sideways scrolling, buttons 56 px high and always visible, the text scrolls to its end, the message stays above the buttons |
| Keyboard | Tab reaches Back, No and Yes; Enter votes. The focus is lost after a vote (R-50, Story_029) |

### Can the tests fail?

| Mistake, in a copy | Result |
| --- | --- |
| 35 mistakes in the app, one at a time | Unit tests noticed 31. Not noticed: no spinner while saving; a vote on another film counts as this one; the space for the navigation bar; the size of the large poster |
| 8 mistakes in the SQL: no check for an earlier vote, no member check, votes of others returned, the table can be read, yes saved as no, everybody counts as done, voting before the start, voting after the end | `voting.cy.ts` noticed 5. Not noticed: voting before the start and after the end, and the missing check for an earlier vote. In the last case the primary key still refuses a second vote, only with a general message |

### Defects

| ID | Severity | Problem | How to reproduce | Proposed fix | Status |
| --- | --- | --- | --- | --- | --- |
| D-13 | Low (test) | The browser test for a lost answer (R-47) doesn't lose the answer. Changing `response.statusCode` has no effect in Cypress 13.17, so the page gets a normal 200. The test passes without using the R-47 code. The app itself is right: tried with an answer that was really lost, and there is a unit test | In "keeps a film when a vote can't be saved" in `cypress/e2e/voting.cy.ts`, record the status that the page receives for the last `cast_vote`. Expected 500, actual 200 | `request.continue((response) => { response.send({ statusCode: 500, body: {} }); })`. Tried in a copy: the page gets 500, loads the night again, and the test passes | Open |
| D-14 | Low | After a vote that wasn't saved, trying again within 2.5 seconds works, but the old message "Something went wrong. Check your connection and try again." stays on screen over the next film. Someone who believes it taps again and votes on a film by mistake, and can't change that | Vote while saving fails once, and tap again after about one second. Expected: the next film without a message. Actual: the next film with the old message, until 2.5 seconds after it appeared | In `handleVote` in `vote.tsx`, call `showToast('')` before `vote`. Tried in a copy: the message disappears and all tests of this screen pass | Open |

### Missing tests

- **Most useful:** a vote that isn't saved on film 2, while film 1 already has the same vote. Without the check on the film's id, the error would be hidden and the film skipped. The code is right now. A test for this was tried in a copy and notices the mistake.
- For D-14: after an error, a second try that works shows no message.
- The browser tests don't notice when voting before the start or after the end would be allowed. A direct `cast_vote` before the start, expecting "The voting hasn't started yet.", would cover the first; the second fits with Story_019 or Story_020.
- Optional: the pressed button shows a spinner while saving.
- No test in the project notices a missing lock, as with Story_017.

### Notes, no defects

- When you leave before a slow vote has reached the server, the group page still counts that film as open until the page is loaded again or the app returns to the foreground.
- A title of more than three lines is cut off with "…".
- While saving, the pressed button only has a spinner and no name for screen readers. This comes from `StyledButton` and is the same everywhere; it fits with Story_029.
- When the group is gone, the group page keeps the old list and the "Vote" button, with "You are not a member of this group." above it. Known since Story_017.
- Votes stay in the database when a member leaves, and count again after joining again. Story_028 decides about members who join or leave.
- Of about ten runs of the voting screen's unit tests with three extra tests in a copy, the first had one more failure than the others. Its name was not recorded, and it didn't come back. The computer was busy at that moment.

### Test assumptions

- TA-13 (locks work the same in Supabase's version) also applies here.
- **TA-14:** returning to the foreground was imitated in the browser with a `visibilitychange` event. Android may give it at another moment.

### What was not tested here

- The real Supabase and its rights. Only M-46, M-47, M-48 and M-50 cover these.
- Android and TalkBack (M-49), and a real large poster from TMDB: the browser used a made-up picture.
- The real end of a voting, which comes with Story_019 and Story_020. It was set by hand or imitated.
- The deployed website, because the changes are not pushed.

### Still to do

| Check | When |
| --- | --- |
| D-13 and D-14, with the two tests above | Preferably before committing: a few lines, already tried in a copy |
| M-49: TalkBack, a real poster and the navigation bar | In the device test run |
| **M-51:** on the phone, turn off the connection, vote, turn it on and vote again; also switch to another app and back while saving. Expected: the film stays with a message, then the next film; every film gets one vote | In the device test run |

---

## Story_019 — See which film won

- **Date:** 2026-12-28
- **Scope:** uncommitted, after the fixes of R-52 to R-55, tested on commit `1cf58dd` plus the uncommitted changes.
- **Result:** Pass. All five acceptance criteria are met in code and browser. No defects. TalkBack and a real poster are still M-56. This is test evidence, not a release approval.

Tested against the imitated Supabase that runs the project's seven SQL files on a temporary Postgres, with made-up accounts and films. "Automated", "Observed" and "Reported" mean the same as above. Reported here are M-53, M-54, M-55 and M-57.

### Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npx jest` | Pass: 31 suites, 197 tests. An earlier run in a copy, at the same time as the web build, had 4 failures from slow tests; one more suite could not start there because the copy lacked a folder |
| All browser tests, on a new build of the current code, run from a copy | Pass: 6 files, 34 tests |
| SQL on the temporary Postgres: 32 + 23 + 21 + 28 earlier checks and 24 for Story_019 | Pass |
| SQL on a separate temporary PostgreSQL 18 with real parallel connections: 23 situations, 300 votings that end at the same instant, and load tests | Pass |
| Extra browser tests (temporary) | Pass: 29 |

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — The last missing vote ends the voting and shows the winner | Pass | Automated: SQL and browser, also when the answer or the reload is lost. Reported: M-54 |
| 2 — Same winner and yes votes for everyone, not who voted what | Pass | Automated: with 5 films, the page of both accounts had the same order and numbers as the database. The answer only has your own votes and a number per film |
| 3 — A tie is picked at random, once | Pass | Automated: 3,000 votings with 3 tied films gave 1,018, 971 and 1,011 wins, and the fourth film never won. The winner stays after a refresh |
| 4 — No winner without a yes | Pass | Automated and observed: "No winner." on the voting screen and the group page, with every film at "0 yes votes" |
| 5 — A vote after the end is refused and the result is shown | Pass | Automated: "The voting has ended." with the winner. No message when that same vote was already saved |

### Business rules, test scenarios and definition of done

| Point | Result |
| --- | --- |
| BR-FINISH-001, ends when every current member has voted | Pass: never earlier. When the last member still to vote leaves, it stays open: Story_028 |
| BR-FINISH-003, most yes votes wins | Pass: also in all votings of the tests below |
| INV-NIGHT-003, the winner doesn't change | Pass: also when members leave, join, are removed or ownership moves |
| Votes of someone who left don't count | Pass |
| Component tests: a winner, a tie, no winner, ranking | Present; the ranking test has a gap, see "Missing tests" |
| Browser test: two accounts see the same winner; refresh after a tie | Present and passing |
| The last two votes at the same moment | No project test; tried below |
| SQL can be run again | Pass: twice, on votings that were already complete, during a last vote and 5 times under load. Results stay the same. Running 006 and then 007 again also keeps the winner |
| Internal functions and tables | Pass: app users can't call the two internal functions and have no direct rights on the three tables |

### Two actions at the same moment

Executed on the PostgreSQL 18 on this computer, with its own temporary data folder and port. The existing database was not used.

| Situation | Result |
| --- | --- |
| Two last votes, on the same or on different films | The second waits, then the voting ends once, with all votes counted |
| The same last vote twice | The second waits, then "The voting has ended." |
| The first of two last votes fails in the end | The voting stays open, one vote is still missing |
| Reading during the end | Doesn't wait, and shows the open voting without a result |
| A member who was done leaves, is removed or joins around the last vote | Nobody waits; the voting ends once |
| The voter leaves or is removed around the last vote | The voting ends once, with that vote when it came first |
| Ownership moves, or the owner leaves | Nobody waits; the voting ends once |
| Last vote, then deleting the group, and the other way round | One waits. The group is gone; a later vote gets "This film is no longer in the list." |
| Last vote, then suggesting a film | "This night is no longer open for new films." |
| Running `007_winner.sql` during a last vote or a read, and the other way round | One waits for the other, nothing is lost |

- **Same instant:** in 300 votings, 8 members gave their last vote at the same planned instant (90% of the votings within 0.03 ms), and in all of them votes overlapped. All 300 ended exactly once, with the right counts and winner. All 5,400 reads during and after it were right.
- **Load test:** about 51,400 random actions over 20 connections. 1,154 votings ended, each once. None of the 7,527 reads showed yes votes without a finished night, a finished night without yes votes, or a second result. No vote was lost or saved twice. No deadlock.
- **Can this test fail?** Yes. Without the two locks, in a copy, only 8 of the 300 votings ended, and the load test gave deadlocks and technical errors.

### Also tried

| Situation | Result |
| --- | --- |
| Last vote saved, answer lost | The winner, without a message |
| Last vote saved, loading the winner fails | "You're done." with the error and "Try again", which shows the winner |
| Answer and loading both lost | The film stays with the general message. The same choice again, returning to the app or going back all show the winner. The other choice: "The voting has ended." and the winner; the first vote stays |
| Last vote given on another device | The winner; a message only when the choice is different |
| "You're done." or the group page is open while someone else ends it | Stays as it was until the app returns to the foreground, then the winner |
| "Vote" on an outdated group page | Opens the winner, without vote buttons |
| Foreground, or an older slow answer, around the last vote | The winner appears and stays |
| Leaving while the last vote is being saved | No late message; the group page shows the winner |
| Group deleted after the end | "You are not a member of this group." above the winner that was already loaded |
| Double tap on the last vote | One vote. "Back to the group" was never under the vote buttons in the sizes below, once the winner showed |
| 360 × 640, 384 × 832 and 412 × 915, with a title of about 145 characters, a tie, no year, with and without poster | No sideways scrolling, nothing cut off in the winner's title, everything can be reached by scrolling |
| Poster fails to load | Film icon |
| 40 films (imitated answer) | All 39 others are listed and can be reached |
| Screen reader, in code and browser | The winner is one item in code and a polite live region in the browser. The poster has no text, because the title is next to it |
| Keyboard | Back and "Back to the group" can be reached. The focus is lost after the last vote (R-50, Story_029) |

### Can the tests fail?

| Mistake, in a copy | Result |
| --- | --- |
| 26 mistakes in the app, one at a time | Unit tests noticed 25. Not noticed: the app sorts the other films by title |
| 13 mistakes in `007_winner.sql`, one at a time | `voting.cy.ts` noticed 8. One of them, a winner chosen again at every read, only in 3 of 4 runs, because it depends on chance. Not noticed: yes votes visible during the voting; the ranking gone; a tie always won by the first film; votes of former members counted; app users can call the internal functions. The code is right on all five: see the checks above |

### Defects

None. D-15 is still free.

### Missing tests

- **Most useful, one word:** in `MovieNightSection.test.tsx`, the other films "Heat" and "Jaws" are also in alphabetical order, so the test can't tell the ranking from sorting by title. Call Jaws "Avatar": tried in a copy, the test passes and notices the mistake.
- **Also useful, in `voting.cy.ts`:** nothing checks that the yes votes stay hidden during the voting (BR-VOTE-004), or that the database puts the winner first (AC2). Two checks were tried in a copy: they pass, and notice both mistakes.
  - At the start of "keeps a film when a vote can't be saved, …", after opening the group: `yesVotes` is `null` for both films in the `@night` answer.
  - In "keeps votes secret, …": `films[0].id` equals `winnerId`.
- No test in the project notices a missing lock, as with Story_017 and Story_018.

### Notes, no defects

- Joining a group at the instant it is deleted is refused by the database with a technical error, so the app falls back to its general message. It comes from `001_groups.sql`, not from this story, and nothing is damaged.
- After the other choice in "Answer and loading both lost", the page doesn't say which vote was kept. This is rare.

### Test assumptions

- TA-13 (locks work the same in Supabase's version) and TA-14 (foreground imitated in the browser) also apply here. No new ones.

### What was not tested here

- The real Supabase. Only M-53, M-54, M-55 and M-57 cover it.
- Android and TalkBack, and a real poster from TMDB (M-56): the browser used a made-up picture.
- Deleting an account at the instant of a last vote, which is a known point for "Delete account".
- The deployed website, because the changes are not pushed.

### Still to do

| Check | When |
| --- | --- |
| The three small test changes under "Missing tests" | Optional, before committing: a few lines, already tried in a copy |
| M-56: TalkBack, the real poster and scrolling | In the device test run |
| **M-58:** on the phone, finish voting so that "You're done." shows, and switch to another app. Let another account give the last vote, then return. Expected: the winner appears by itself | In the device test run |

---

## Story_020 — End the voting early

- **Date:** 2026-12-28
- **Scope:** uncommitted, after the fixes of R-56 and R-57, tested on commit `02118e5` plus the uncommitted changes. A short round on three points: two actions at the same moment, rights, and the app in the browser.
- **Result:** Pass. All three acceptance criteria are met in code and browser. No defects. This is test evidence, not a release approval.

Tested against the imitated Supabase with the project's eight SQL files and made-up accounts. "Automated", "Observed" and "Reported" mean the same as above. Reported here are M-60, M-61 and M-62.

### Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npx jest` | Pass: 31 suites, 209 tests, with a limit of 30 s per test. An earlier run with the normal 5 s, at the same time as the load on the database, had 4 failures in 3 suites: three time-outs and one message that wasn't there in time |
| All browser tests, on a new build of the current code, run from a copy | Pass: 36 tests |
| SQL on the temporary Postgres: the 16 checks for Story_020 | Pass |
| SQL on a separate temporary PostgreSQL 18 with real parallel connections: 19 situations in a fixed order and 1,000 votings at the same instant | Pass |
| Extra browser tests (temporary) | Pass: 20 |

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — The owner ends it and confirms, the votes so far decide | Pass | Automated: winner, order and yes votes on the page match the database, also after a refresh. Reported: M-61 |
| 2 — Nobody voted: no winner | Pass | Automated: "No winner." for both accounts |
| 3 — Not offered to members, direct request refused | Pass | Automated: no button, and "Only the owner of this group can do that."; the voting stays open. Reported: M-61 |

### Two actions at the same moment

Executed on the PostgreSQL 18 on this computer, with its own temporary data folder and port. The existing database was not used.

| Situation | Result |
| --- | --- |
| End and a last vote, in both orders | The second waits. The voting ends once; the vote counts only when it came first. Otherwise "The voting has ended." or "The voting has already ended." |
| End and a vote that isn't the last, in both orders | The same: counted when first, refused when second |
| End twice (double tap or two devices) | The second waits, then "The voting has already ended." |
| The first of the two fails in the end | The second goes on normally |
| End while a member leaves, is removed or joins | Nobody waits; ends once |
| End while ownership moves or the owner leaves | Ends once. As long as the move isn't final, the old owner can still end it; after that, only the new owner |
| End, then deleting the group, and the other way round | One waits. The group is gone; a later end gets "This movie night no longer exists." |
| Running `008_end_voting.sql` during an end, and the other way round | Nobody waits, nothing is lost |

- **Same instant:** 1,000 votings in ten kinds of situations, with 2 to 5 connections each and 3,300 actions; the actions overlapped in 998. Meanwhile `008_end_voting.sql` was run again 10 times. No voting ended twice, no accepted vote was lost or changed, no refused vote was saved, and all 1,758 yes counts and all winners were right. Every refusal had a clear message. No deadlock, and nobody who was never the owner could end it.
- 21 of the 900 votings whose group still existed stayed open, all because ownership had just moved and the old owner was refused. That is right.
- **Can this test fail?** Yes. Without `for update` in `end_voting`, in a copy, 99 votings ended more than once, 80 yes counts were wrong, 14 stored winners changed and 127 actions failed with a deadlock.

### Rights

Asked directly as an app user, without the app. After each group of refusals the phase, winner, votes and yes votes were unchanged.

| Who or what | Result |
| --- | --- |
| Member, outsider, former owner (still a member, or left) | "Only the owner of this group can do that." |
| No user id | "You need to be logged in." |
| Not logged in (`anon`), also with the owner's id | "permission denied" |
| Unknown or empty id, or the id of the group | "This movie night no longer exists." |
| Before the start | "The voting hasn't started yet." |
| Already ended | "The voting has already ended."; the result and the time stay the same |
| New owner | Allowed |

App users still can't call `finish_night` themselves.

### Also tried

| Situation | Result |
| --- | --- |
| Dialog with 3, 2, 1 and 0 unfinished members, on a page that isn't refreshed | "3 members haven't …", "2 members haven't …", "1 member hasn't …", and without a number at 0 (after the last unfinished member left) |
| Ended meanwhile, then "End voting" (R-56) | The dialog closes, the winner shows, nothing is sent |
| Ended while the dialog is open | "The voting has already ended." and the winner |
| Confirming before the number in the dialog is loaded | Ends normally; the late answer changes nothing |
| Ended, but the answer got lost | The general message, but the page shows the winner, as when starting the voting |
| Error 500, not ended | The general message, still voting; trying again works |
| Ended, but loading the result fails | See the notes |
| Two taps on confirm, 40 and 150 ms apart | One request, one message |
| Cancel while saving | Ignored |
| A member is on the voting screen when the owner ends it | The next vote gives "The voting has ended." and the winner; that vote isn't saved |
| Ownership moved while the dialog is open | Refused with the reason, and the button disappears |
| Group deleted, then "End voting" and confirm | "This movie night no longer exists." |
| 360 × 640, 384 × 832 and 412 × 915 | No sideways scrolling. "End voting" and the confirm button are 56 px high, Cancel 48 px |
| Keyboard | Enter and Space open the dialog, Tab stays inside it, Escape closes it and returns to the button. The focus is lost after ending (R-50, Story_029) |

### Can the tests fail?

| Mistake, in a copy | Result |
| --- | --- |
| 3 mistakes in the app | Unit tests noticed 2: the wrong id is sent, and the group isn't loaded again after a refusal. Not noticed: the late answer closes any open dialog, not only this one |
| 5 mistakes in `008_end_voting.sql` | `voting.cy.ts` noticed 3: no owner check, any member may end it, ended without counting. Not noticed: ending twice is allowed, and no lock |

The code is right on all of these.

### Defects

None. D-15 is still free.

### Missing tests

- **Most useful, one line:** ending twice. At the end of "counts the votes given so far …" in `voting.cy.ts`: `expectRefused('end_voting', 'The voting has already ended.');`. Without this check in the SQL, a second request could pick another winner after a tie. Tried in a copy: it passes, and notices the mistake.
- **Optional:** in `group.test.tsx`, open "End voting" with a slow answer, cancel, open "Delete group", then let the answer say `FINISHED`: the second dialog must stay open. Tried in a copy: it passes, and notices the mistake.
- No test in the project notices a missing lock, as with the earlier stories.

### Notes, no defects

- When ending works but loading the result fails, the message says "Voting has ended" while the page still shows "End voting" with the general error. Tapping it again shows the winner. This is the same as when starting the voting.
- Two clicks in the very same instant, which a finger can't do, send two requests. The voting still ends once; "The voting has already ended." shows briefly before "Voting has ended".
- In 19 of the 1,000 votings, ownership became final just after the old owner was checked. The voting still ended once, with the right result.

### Test assumptions

- TA-13 (locks work the same in Supabase's version) also applies here. No new ones.

### What was not tested here

- The real Supabase. Only M-60, M-61 and M-62 cover it.
- Android and TalkBack.
- The deployed website, because the changes are not pushed.

### Still to do

| Check | When |
| --- | --- |
| The test for ending twice | Optional, before committing: one line |
| **M-63:** on the phone with TalkBack, end a voting early as the owner. Expected: the title and text of the dialog are read, both buttons can be reached, and the winner and "Voting has ended" are read afterwards | In the device test run |

---

## Story_021 — Start a new night

- **Date:** 2026-12-28
- **Scope:** uncommitted, after the fixes of R-58 and R-59, tested on commit `f028378` plus the uncommitted changes. A full round, because the function deletes data and decides which night a group sees.
- **Result:** Pass. All four acceptance criteria are met in code and browser. No defects. This is test evidence, not a release approval.

Tested against the imitated Supabase with the project's nine SQL files and made-up accounts. "Automated", "Observed" and "Reported" mean the same as above. Reported here are M-65, M-66 and M-67.

### Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npx jest` | Pass: 31 suites, 223 tests |
| All browser tests, on a new build of the current code, run from a copy | Pass: 38 tests |
| SQL on the temporary Postgres: the 20 checks for Story_021, and 15 rounds in a row in one group | Pass |
| SQL on a separate temporary PostgreSQL 18 with real parallel connections: 33 situations in a fixed order and 1,100 groups at the same instant | Pass |
| Extra browser tests (temporary) | Pass: 35. Two failed first because of a wrong film title in the test itself |

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — An empty night, with or without a winner | Pass | Automated: both cases on the page and in the database. Reported: M-66 |
| 2 — Old result gone, 3 films each again | Pass | Automated: for both accounts; the owner adds 3 films, two of them the same as last time, and a fourth is refused; then a second full round with a new winner. Reported: M-66 |
| 3 — Not offered to members, direct request refused | Pass | Automated: no button, "Only the owner of this group can do that.", and the result stays. Reported: M-66 |
| 4 — Twice makes one night, new films are kept | Pass | Automated: see the next table and "Also tried" |

BR-NEW-001 and BR-NEW-002 are met: the result stays after Cancel and after every refusal, and no film or vote of the old night is left.

### Two actions at the same moment

Executed on the PostgreSQL 18 on this computer, with its own temporary data folder and port. The existing database was not used.

| Situation | Result |
| --- | --- |
| New night twice | The second waits, then "A new night has already started." If the first fails in the end, the second goes on normally |
| New night and suggesting a film | The film waits, and is then refused with "This night is no longer open for new films."; trying again works. See the notes |
| New night and deleting the group, or the last member leaving, in both orders | One waits. The group is gone, with everything in it; a later new night gets "A new night has already started." |
| New night and the owner leaving, in both orders | One waits. When the owner left first: "Only the owner of this group can do that.", and the result stays for the next owner |
| New night while a member leaves, is removed or joins, or a new invite code is made | One new night, and the members are right |
| New night while ownership moves | Works. As long as the move isn't final, the old owner can still start it |
| New night, then a vote, ending or starting the voting, or removing a film with the old ids | Refused with a clear message; the new night isn't touched |
| The last vote or ending the voting, then a new night | The new night waits and then starts. The other way round: "The voting hasn't ended yet." |
| New night while a member reads the group | The complete old result until the new night is final, never a mix |
| New night while the account of a member is deleted, in both orders | One waits, both succeed |
| Running `009_new_night.sql` during a new night, and the other way round | Nobody waits, nothing is lost |

- **Same instant:** 1,100 groups in eleven kinds of situations, with 2 to 5 connections each; the actions overlapped in 1,093. Meanwhile `009_new_night.sql` was run again 10 times. All 900 of these groups that still existed had exactly one night, and no night was replaced twice. None of the 697 accepted new films was lost, nothing of an old night was left, and 40 other groups were unchanged. 8,502 reads never showed a mix. Every refusal had a clear message and there was no deadlock.
- The account of the owner who made the group, deleted at the same instant as a new night: 200 times without an error or deadlock. The group then goes too, as before this story.
- **Locking the group first is needed.** The same 500 groups (deleting, owner leaving, last member leaving, members leaving) gave 47 failed requests with a deadlock without that lock, in a copy, and none with it. The deadlocks were only in groups that were being deleted.
- **Locking the night is needed too.** Without `for update`, in a copy, 392 second requests in 400 groups failed with a technical database error instead of the clear message. No film was lost there, because a group can only have one night.

### Rights

Asked directly as an app user, without the app. After the refusals the night, films, votes and groups were unchanged.

| Who or what | Result |
| --- | --- |
| Member, outsider, former owner (still a member, or left) | "Only the owner of this group can do that." |
| No user id | "You need to be logged in." |
| Not logged in (`anon`), also with the owner's id | "permission denied" |
| Unknown or empty id, or the id of the group | "A new night has already started." |
| Owner, while suggesting or voting | "The voting hasn't ended yet." |
| New owner | Allowed |

App users still can't read or change the tables themselves. Fifteen rounds in a row, with and without a winner, ended by the last vote or by the owner: each started empty, with 3 films per member and the same films allowed again.

### Also tried

| Situation | Result |
| --- | --- |
| R-58: each of the four dialogs about the night, with a newer night in the same phase and with the next phase, then back to the foreground | The dialog closes and nothing is sent (8 cases) |
| R-58: Leave, Delete and Make owner, the rename sheet with text in it | Stay open |
| R-58: nothing changed, or only a film was added | The dialog stays open |
| New night started on another device, page not refreshed, then confirm | "A new night has already started.", and the new films show |
| Member on the voting screen | The next vote gives "This film is no longer in the list." and "There is no voting right now."; if the new night is already being voted on, its first film shows. The vote isn't saved |
| Member looking at the winner on the voting screen, or at the old result on the group page, back to the foreground | "There is no voting right now.", and the empty night |
| Member on the suggest screen of the old night | The film goes into the new night, as the review accepted |
| Member removes a film of the old night | "This film is no longer in the list."; the same film in the new night stays |
| Saved, but the answer got lost | The general message, but the page shows the empty night |
| Error 500, not saved | The general message, the result stays; trying again works |
| Saved, but loading the new night fails | See the notes |
| Two taps on confirm, 40 and 150 ms apart | One request, one message |
| Cancel while saving | Ignored |
| Ownership moved while the dialog is open | Refused with the reason, the button disappears, the result stays; the new owner can start it |
| Group deleted while the dialog is open | "A new night has already started." and "This group does not exist, or you are not a member." (accepted in the review) |
| 360 × 640, 384 × 832 and 412 × 915 | No sideways scrolling. "New night" and the confirm button are 56 px high, Cancel 48 px |
| Keyboard | Enter and Space open the dialog, Tab stays inside it, Escape closes it and returns to the button. The focus is lost after confirming (R-50, Story_029) |

### Can the tests fail?

| Mistake, in a copy | Result |
| --- | --- |
| 5 new mistakes in the app: wrong id, refusal ignored in the service or on the page, confirm not locked while saving, numbers in "End voting" not loaded again | Unit tests noticed all 5 |
| 7 mistakes in `009_new_night.sql` | `voting.cy.ts` noticed 4: no owner check, any member may start it, no check of the phase, no check whether the old night still exists. Not noticed: refused only during the voting and not while suggesting, the finished nights of all groups are deleted, and no locks |

The code is right on all of these.

### Defects

None. D-15 is still free.

### Missing tests

Both optional, for `voting.cy.ts`. Tried in a copy: all 17 tests pass with them, and both mistakes are noticed.

- **While suggesting:** in "needs at least 2 films", after the refusal of `start_voting`: `expectRefused('start_new_night', "The voting hasn't ended yet.");`. Without this check in the SQL, a direct request could throw away the films that were just suggested.
- **Other groups:** at the end of "starts an empty night after the result, only once", log in as the owner, open `${GROUP} nobody` and check that `winner` still contains "No winner.". Without the right condition in the SQL, a new night could delete the results of other groups.
- No test in the project notices a missing lock, as with the earlier stories.

### Notes, no defects

- A film suggested in the few milliseconds in which the new night is being saved is refused with "This night is no longer open for new films.", although a new one has just started. Nothing is lost, and trying again works.
- When the new night is saved but loading it fails, the message says "New night started" while the old result stays with the general error at the top of the page. Tapping "New night" again gives "A new night has already started." and shows the new night; its films are kept. This is the same as when starting or ending the voting.
- On a very slow connection, going to another app and back while the new night is being saved can close the dialog before the answer arrives. Another dialog opened in that time is locked, and closes when the answer arrives. Nothing wrong is sent.
- Two clicks in the very same instant, which a finger can't do, send two requests. There is still one new night; "A new night has already started." shows briefly before "New night started".

- The existing test "picks one winner after a tie" (Story_019) can fail without a mistake in the app. It compares the whole text of the winner, and when a poster can't be loaded, the film icon that replaces it counts as text. Here it failed in 2 of the 11 runs of that file with posters blocked, when Heat won. With working posters this shouldn't happen. Comparing only the title would prevent it.

### Test assumptions

- TA-13 (locks work the same in Supabase's version) and TA-14 (foreground imitated in the browser) also apply here. No new ones.

### What was not tested here

- The real Supabase. Only M-65, M-66 and M-67 cover it.
- Android and TalkBack.
- The deployed website, because the changes are not pushed.

### Still to do

| Check | When |
| --- | --- |
| The two test additions above | Optional, before committing |
| **M-68:** on the phone with TalkBack, start a new night as the owner. Expected: the title and text of the dialog are read, both buttons can be reached, and "New night started" and the empty night are read afterwards. Then open the dialog again after a next voting, start the new night on another device and return to the app: the dialog closes | In the device test run |

## Story_022 — Vote by swiping

- **Date:** 2026-12-28
- **Scope:** uncommitted, after the fixes of R-60 to R-63, tested on commit `edb2485` plus the uncommitted changes. A lighter round: no SQL or concurrency tests, because the database didn't change.
- **Result:** Fail. AC1 and AC2 are not met with touch in the tested browser. Three open defects: D-15 and D-17 can save a wrong vote, which can't be changed; D-16 leaves the voting screen. This is test evidence, not a release approval.

"Automated", "Observed" and "Reported" mean the same as above. Reported here are M-70 and M-71.

**How touch was tested:** in Microsoft Edge 159 on Windows, without a window, with a temporary profile and phone emulation (384 × 832 unless stated otherwise). The touches were sent through the browser's own input (`Input.dispatchTouchEvent`), so the browser scrolled, zoomed and went back by itself. It was not a real finger, not Chrome on Android and not the Android app. A second way of making touches (`Input.synthesizeScrollGesture`) sent no movements to the page, so its results are not used.

### Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npx jest` | Pass: 32 suites, 238 tests |
| All browser tests, on a new build of the current code, run from a copy, imitated Supabase | Pass: 39 tests. They swipe with mouse events made in JavaScript, so they can't notice D-15 to D-17 |
| Extra tests with touch, mouse and keyboard (temporary) | Three defects, see below |

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — A long swipe votes, the next film appears | **Not met** for touch to the right (D-15, D-16). Met to the left and with the mouse | Automated. Reported: M-70 (mouse) |
| 2 — A short swipe comes back, nothing saved | **Not met** right after a swipe to the right (D-15). Otherwise met | Automated. Reported: M-70 (mouse) |
| 3 — Icon and colour while dragging | Pass | Automated: the icon is full exactly at the limit, at four widths; seen in screenshots |
| 4 — A long synopsis scrolls without a vote | Pass with one finger; two fingers: D-17 | Automated |
| 5 — Not saved: the card comes back with a message | Pass | Automated |
| 6 — The buttons work as before | Pass | Automated: the existing tests, Enter and Space |

### Defects

**D-15 (high): after a Yes swipe, a small movement on the next film saves No**

- **Steps:** open the voting screen from the group page. Swipe the first film 170 px to the right. On the next film, move a finger 30 px to the right and let go.
- **Expected:** the first film gets Yes, the second card comes back without a vote.
- **Actual:** the second film gets No.
- **How often:** 30 px to the right: 8 of 8, in 4 of them after waiting 3 seconds. 80 px to the right: 4 of 4. A second Yes swipe of 170 px saved nothing, 4 of 4. No wrong vote after 20 px to the right, 30 px to the left or a slightly slanted scroll (4 each), or after a No swipe. Without a page to go back to: 0 of 8 with 30 px.
- **Cause:** the event log shows that the browser keeps the last movement of the Yes swipe and delivers it during the next touch. The card then calculates a large distance to the left. It only happened when the browser had a page to go back to, so its own back swipe is probably involved.
- **Real or test setup:** the wrong votes were really saved in the imitated database. The late movement comes from Edge with emulated touch; whether a real phone does this is not known (M-73).

**D-16 (high): a longer swipe to the right leaves the voting screen**

- **Steps:** open the voting screen from the group page and swipe a film 220 px or more to the right.
- **Expected:** Yes is saved and the next film appears.
- **Actual:** the browser goes back to the group page. A normal swipe is saved as Yes, a very fast one (4 movements) isn't saved.
- **How often:** 20 of 20 with 220 and 300 px: the vote was saved in 12 and lost in 8. Swipes of 150 to 200 px stayed, 12 of 12, and so did all swipes to the left.
- **Cause:** `overscroll-behavior-x: none` is set on `body` in `+html.tsx`, and has no effect there: with the rule removed the result was the same (12 of 12). On `html` it does work.
- **Real or test setup:** this is the browser's own back swipe, in Edge on Windows with emulated touch. Chrome on Android was not tested (M-73).

**D-17 (medium): zooming or moving with two fingers votes**

- **Steps:** put two fingers on a film, keep one still and move the other sideways, as when zooming; let go.
- **Expected:** no vote.
- **Actual:** moving a finger to the right saves Yes, to the left No.
- **How often:** 12 of 12 in three repeated situations: spreading with one finger still, pinching with one finger still, and a second finger that lands during a swipe. Of nine two-finger gestures tried once, five voted; those in which both fingers moved evenly, or up, didn't. On a page that is already zoomed in (1.5, 2 and 3 times), moving the page sideways with one finger also voted, at each size.
- **Cause:** `SwipeCard` doesn't look at the number of fingers or the zoom. React Native's `PanResponder` counts the distance of the finger that moves.
- **Real or test setup:** the mistake is in the app's own code, so it doesn't depend on Edge. The Android app uses the same code, but was not tested.

**Fixes tried in a copy**

| Fix | Result |
| --- | --- |
| Only move the rule from `body` to `html` | **Not enough.** D-16 is gone (12 of 12 swipes stay), but D-15 stays: No was saved 8 of 8 times. Very fast swipes to the right are still not saved (4 of 4) |
| `touch-action: pan-y` on the card, and swipes with two fingers ignored | D-15: 0 wrong votes in 8 tries with 30 px and 4 with 80 px, and a second Yes swipe is saved. D-16: 8 of 8 swipes stay and are saved, also fast ones. D-17: 0 votes in 12 tries. Scrolling still works. The 32 unit tests of the card and the screen pass |

- Suggested: the second fix. `touchAction` in `StyleSheet` gives a type error, so put the rule in the page styles of `+html.tsx`. As a CSS rule on the card alone, with `pan-y pinch-zoom`, swiping and scrolling also worked.
- `pan-y` stops zooming with two fingers on the card. With `pinch-zoom` added, zooming stays possible, but then swipes must also be ignored while the page is zoomed in. That choice is open.
- Not checked with the fix: a page that is already zoomed in, all 39 browser tests, and the Android app.

### Also tried

In most of these there was no page to go back to, so that D-15 and D-16 didn't get in the way (TA-16).

| Situation | Result |
| --- | --- |
| Scrolling up and down, slanted, in an arc, in a zigzag, and 24 quick slanted scrolls | No vote |
| Scroll first, then 270 px sideways without lifting the finger | No vote |
| Swipe first, then up | The card follows the sideways distance only; the page doesn't scroll. Past the limit it votes |
| Out and back to the middle | No vote. Right and then far left: No |
| Swipe from the title, poster, synopsis, top edge of the card, or the edges of the screen; after scrolling down | Votes as expected; the next film starts at its top |
| Finger down on the previous film (R-60), film replaced during a swipe | No vote on the next film. In the second case the first new swipe is ignored, the next one works (3 of 3) |
| Quick swipes in a row (R-61), 16 combinations of speed and slow answers | 96 votes, each for the film on which the swipe began, one per film |
| Swipe and button together, in both orders; button tapped during a swipe | One vote: the first one |
| Double tap on Yes, double tap on the card, finger from No to Yes | One vote; nothing; nothing |
| Vote refused, failed, or slow and then failed | Card back, message shown. After the failed vote the next swipe was saved |
| Saved, but the answer got lost | The next film appears. If loading the night fails too, the film stays with the general message; the next swipe gives "You already voted on this film." and the first vote stays |
| Voting ended during a swipe; new night with the same film | No vote, clear message; a swipe on the new night works |
| Last vote of the group; going back while saving or during a swipe | Winner shown; saved once; not saved |
| Cancelled touch | Card back, no vote, the next swipe works |
| 360, 384, 412 and 1440 px, with a long title | No sideways scrolling, also while dragging. The card leaves the view completely (R-62) |
| Mouse, right mouse button, arrow keys, icons for screen readers | Votes; nothing; nothing; hidden with `aria-hidden` |

### Can the tests fail?

Ten new mistakes in a copy, only with the unit tests of the card and the screen. Five were noticed: a cancelled touch votes, 45 degrees counts as a swipe, speed counts, yes and no swapped in the screen, two saves at once. Five were not: the scroll view may take over a swipe, the card takes every touch (no scrolling or taps), the icons are not hidden from screen readers, the icons catch taps, text can be selected. The code is right on these.

### Missing tests

- D-17: a second finger during a swipe, and two fingers from the start, must not vote (`SwipeCard.test.tsx`).
- D-15 and D-16: a test with real browser touch. Cypress can send it with `Cypress.automation('remote:debugger:protocol', …)`, but its built-in browser may not have a back swipe; not tried.
- That putting a finger down returns `false`, so scrolling and taps still work, and that the icons are hidden from screen readers.

### Test assumptions

- TA-15: touch sent by the browser's developer tools behaves like a finger. Only a phone can confirm this.
- TA-16: the results without a page to go back to also hold with one, apart from D-15 and D-16.

### Not checked

- Chrome on Android, the Android app, a real finger, the back gesture of the phone, TalkBack, smoothness (M-72, M-73).
- The limit in detail with touch at 360 and 412 px (only with the mouse); landscape; holding a finger still for a long time; a sideways swipe on a touchpad that goes back.
- The two buttons one after the other with a finger at 360, 384 and 412 px: only Yes was tapped, because the voting was then done.
- Whether the five unnoticed mistakes are noticed by the browser tests.
- The real Supabase, except M-70 and M-71 (reported), and the deployed website.

### Still to do

| Check | When |
| --- | --- |
| Fix D-15, D-16 and D-17, then test them again | Before committing |
| **M-73:** on the phone, in Chrome and in the app: open the voting from the group page. Swipe a film far to the right; then move the next one a little to the right and let go. Then zoom with two fingers on a film. Expected: the voting screen stays, only the first film gets a vote | After the fixes; doing it in Chrome before them would show whether D-15 and D-16 happen on a phone |

## Story_023 — Get a notification when voting starts

- **Date:** 2026-12-29
- **Scope:** uncommitted, after the fixes of R-64 to R-67, tested on commit `2a1c4a7` plus the uncommitted changes. Most of the work went into the database, because `start_voting` was replaced and every group depends on it.
- **Result:** Pass. The acceptance criteria are met; what needs a real phone was reported by the developer. No defects. This is test evidence, not a release approval.

"Automated", "Observed" and "Reported" mean the same as above. Reported here are M-75 to M-82 and M-84. Nothing was sent to the real Supabase, Expo or Firebase.

### Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npx jest` | Pass: 35 suites, 271 tests. The first run in the new copy, with an empty cache, failed: 4 tests in 3 files, at least 3 of them on the time limit of 5 seconds. The next run passed without a change |
| All browser tests, on a web build of the current code, imitated Supabase | Pass: 39 tests |
| SQL on a separate temporary PostgreSQL 18 with real parallel connections, `pg_net` imitated | Pass: 40 situations in a fixed order, 2,950 groups in two mixed runs and one run about deleted accounts, and 1,800 votings started in waves of 30 |
| 13 situations with the real JavaScript of `expo-notifications`; only its native part, Expo and Supabase were imitated (temporary) | Pass |
| Extra browser checks in Edge without a window (temporary): the prompt and the normal web version | Pass: 22 of 23. The other one was a mistake in the check: it also matched the names of the app's own files |

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — Notification with the group's name, app open, in the background and closed | Pass | Automated: message and receivers. Reported: M-80, M-81 (a real start with the app closed; test messages with the app open and in the background) |
| 2 — None for the owner | Pass | Automated: no message to the phone of the person who started, in all runs. Reported: M-81 |
| 3 — After a refusal the app works and doesn't ask again | Pass | Automated: "Not now" and refusing in Android's question. Reported: M-82 |
| 4 — The voting starts when sending fails | Pass | Automated: see "When sending fails" |
| 5 — Nothing in the browser or Expo Go | Pass | Observed in the web build. Expo Go: only the existing unit test |
| 6 — README steps | Pass | Reported: M-81. The steps were not followed again here |
| 7 — No service account key in the repository or app | Pass | Automated: see "Secret key" |

### Two actions at the same moment

Its own data folder and port; the developer's database was not used. A situation in a fixed order holds the first action open while the second one starts.

| Situation | Result |
| --- | --- |
| Starting twice | The second waits, then "The voting has already started." One request to Expo. If the first is undone, the second goes on |
| Two groups start, with the same old phone to delete | The second waits until the first is saved, then both have started and sent. Without an old phone nobody waits |
| An old phone registers again | One waits. The registration is never lost. Registered first: the phone gets the message |
| A phone registers, is new, or moves to another user | Nobody waits. The message goes to the phones as they were saved at that moment |
| A member joins, leaves or is removed; the owner leaves; ownership moves; the group is renamed | Nobody waits. The members as saved at that moment get the message |
| Group deleted, film added or removed, in both orders | One waits, and a refusal has a clear message |
| Account of a member or the owner deleted | One waits. See the first note |
| Running `010_notifications.sql` again | One waits, nothing is lost |

- **Two mixed runs:** 2,250 groups in eleven kinds of situations, with up to 4 actions and a session that adds old phones. The actions overlapped in 1,492 groups. 2,069 starts were accepted, never two for one night. No group got two requests, no phone got a message twice, and no phone of another group got one. A member who didn't change was never missed when something was sent.
- An outsider's phone got a message 277 times: each time the outsider had joined, or the phone had moved to a member.
- 205 messages went to phones of 61 days old that had not registered again. In the second run, where this was recorded, all of these were added after the start had begun. That is the test setup: a real registration always has the time of now.
- **Waves:** 1,800 groups, 30 connections at a time, with 0, 200 or 2,000 old phones to delete and 40 of them registering again. All 1,800 votings started and sent. No deadlock. Half took less than 4 ms, the longest 95 ms.

### When sending fails

| `pg_net` or the phone table, imitated | Result |
| --- | --- |
| Gives an error, or is missing; phone table missing | The voting starts, with a warning in the database log. Starting again: "The voting has already started." |
| Second of two requests fails (more than 100 phones) | The voting starts, and nobody gets a message |
| Takes 3 seconds | The voting starts after 3 seconds |
| Takes 12 seconds, with a limit of 8 seconds per request | **The voting doesn't start.** See the second note |
| Another session holds an old phone for 3 seconds | The voting starts when it lets go |

### In the app

| Situation | Result |
| --- | --- |
| Allowed, app open for 3 seconds (R-64) | The phone is asked for its address once, two registrations, then it stops. Without the fix, in the same test: 105 requests to Expo |
| The address really changes; five new ones in a row | One registration for each, then it stops |
| The address changes while offline | Not registered again on return, but the library itself passes the new address on to Expo when it is online. The address in the database stays the same |
| Another account logs in while registering | The phone ends with the new account. See the third note for a very slow request |
| Logging out while registering | Refused, nothing saved, nothing afterwards |
| Allowed later in Android's settings, then back (R-65) | Registered |
| Offline at the start, ten quick returns | One attempt for each return, none in between. Online again and back: registered |
| "Turn on", then allow | First the channel, then Android's question. Three registrations, then it stops |
| "Turn on" while offline | The prompt closes. Online again and back: registered |
| "Turn on", then refuse; "Not now" | Nothing registered, not asked again |
| Android 12 and older (allowed by default) | No question, registered at once |

### The prompt and the web version

The prompt was shown in the browser with a temporary change in a copy.

- At 360 × 640, 384 × 832 and 412 × 832 it fits, with 24 px at the sides. "Turn on" is 56 px high, "Not now" 48 px.
- Not now, a tap beside it and Escape (Android's back) close it and count as an answer. "Turn on" closes it at once, also while Android is still busy. When the answer can't be saved, it closes too and Android isn't asked. Two quick taps count once.
- When it arrives late, it comes on top of an open dialog or the ⋮ menu. After "Not now" that dialog or menu is still there, and the dialog can be closed as usual.
- Leaving the page before it arrives: it doesn't appear on the list of groups. Unknown group: no prompt.
- The normal web version asked nothing, also after coming back to it, and sent nothing to other hosts. There were no errors in the console; the only warning is about a line in `+html.tsx` that this story didn't change. Starting a voting worked and made one message, for the member only.

### Secret key

| Place | Private key or service account in it? |
| --- | --- |
| All files that git would commit | No. Only `.gitignore` contains the name of such a file |
| Earlier commits, for a private key | No |
| `app-release.apk` of 17:37, built after the fixes, 1,310 files | No |

`.env` and `cypress.env.json` are not among the files that git would commit. They were not opened.

### Can the tests fail?

Eleven new mistakes in a copy, with the unit tests of the parts that changed. Seven were noticed. Not noticed:

- The layout doesn't use `usePushRegistration`: then no phone is registered at the start of the app.
- The channel isn't made when registering. On Android 12 and older, that is the only place where the app makes it.
- The channel has a low importance, so there is no banner.
- The answer is remembered only after Android's question.

The code is right on all of these.

### Defects

None. D-18 is still free.

### Missing tests

The first two were tried in a copy, where they notice the first three mistakes above.

- **Layout (recommended):** a new `__tests__/screens/layout.test.tsx` that shows `app/(app)/_layout.tsx` and checks that `usePushRegistration` is called.
- **Channel:** in `pushService.test.ts`, check that `registerPushDevice()` alone calls `setNotificationChannelAsync` with `'voting'` and the high importance.
- No test in the project checks who gets a message, or that the voting starts when sending fails. The database checks for this are only temporary files.

### Notes, no defects

- **Deleting an account:** the database can block when the account of the person who made the group is deleted at the moment the voting starts, and that person has a phone of more than 60 days old. After 1 to 2 seconds it stops one of them; this can also be a second start of the same night. In a separate run with 700 such groups, the voting had started and the message was sent in every group that still existed afterwards. Deleting the account sometimes failed and had to be done again. The app can't delete accounts yet; keep it in mind for that story.
- **Very slow `pg_net`:** the time limit of a request isn't caught by `when others`, so then the voting doesn't start. According to ADR011 the real `pg_net` sends later and doesn't wait for Expo, so this isn't expected (TA-17). The review noted the same.
- **Very slow registration:** if the request of the previous user reaches the database after that of the new user, the phone stays linked to the previous user until the next registration. It needs a request that takes longer than logging out and in. Look at this in Story_025, which is about who gets notifications on a phone.

### Test assumptions

- TA-13 (locks work the same in Supabase's version) also applies here.
- TA-17: the real `pg_net` only stores the request, in the same transaction, and returns at once. The imitation does that too.
- TA-18: the native part of `expo-notifications` calls the listener after each question for the address, as the review found in its source. M-83 checks the result on a phone.

### Not checked

- A real phone, the real `pg_net`, Expo and Firebase, except for what the developer reported.
- The loop of R-64 on a real phone (M-83).
- Airplane mode and then online again, TalkBack, and a phone with Android 12 or older.
- The prompt on Android itself, on top of another dialog; large text; landscape.
- Expo Go by hand, and the deployed website, because the changes are not pushed.

### Still to do

| Check | When |
| --- | --- |
| The two test additions above | Optional, before committing |
| **M-83:** `updated_at` stays the same while the app is open | With the Android build of Story_024 |
| **M-85:** after installing again, with TalkBack on, open a group. Expected: the title and text of the explanation are read, and both buttons can be reached | In the device test run |
| **M-86:** put the phone in airplane mode, start the voting in the browser, and go online again. Expected: the notification still arrives. Then, after installing again, tap "Turn on" in airplane mode, go online and return to the app. Expected: the phone is in `push_devices` | In the device test run |

## Story_024 — Open the group from the notification

- **Date:** 2026-12-29
- **Scope:** uncommitted, after the fixes of R-68 and R-69, tested on commit `8ed3f87` plus the uncommitted changes. A light round: a small story, no database changes, already tried on a phone.
- **Result:** Pass with notes. All acceptance criteria are met. No defects. The unit tests didn't pass in one complete run here, because of the time limit of 5 seconds: see "Checks". This is test evidence, not a release approval.

Reported by the developer: M-83 and M-87 to M-89. Nothing was sent to the real Supabase, Expo or Firebase.

### Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npx jest`, two shards at the same time, 37 suites, 290 tests | **No complete pass.** First run, with an empty cache: 6 failed, 5 on the time limit and 1 in the same file right after such a test. Second run: 289 passed, 1 failed on the time limit (`NotificationPrompt`, "explains first", Story_023). The review saw the same with a test of that file. Every other test passed in the second run |
| All browser tests, on a web build of the current code, imitated Supabase | Pass: 39 tests |
| 100 extra browser checks of taps (temporary) | Pass |

For the extra checks, a copy of the app ran in Edge without a window, with its real pages and router and the library's real JavaScript for taps. Only the native part, the phone's storage and Supabase were imitated. The copy used the Android `pushService.ts` in the browser, without the check for Android and without registering the phone.

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — The group opens: app closed, in the background or open | Pass | Observed: app started by a tap, and app open. Background: Reported, M-87; for the JavaScript it is the same as open |
| 2 — Voting has ended: the result | Pass | Observed: started by the tap, already open, and ended while the group page was open. Reported: M-89 |
| 3 — No longer a member: the message | Pass | Observed: the message, and nothing about the group. Reported: M-89 |
| 4 — Back goes to the groups | Pass | Observed from every page below. Reported: M-87 |
| 5 — The old notification doesn't open the group again | Pass | Observed: normal start, the same tap given again, and the order A, B, A. Reported: M-88. See the notes for two rare exceptions |

### Taps

| Situation | Result |
| --- | --- |
| From the groups, the profile, another group, the same group, suggesting and voting | Only the group is open; back goes to the groups |
| "+" sheet open, at the first step and at "Start a group" (R-68) | The sheet closes and doesn't come back. "+" opens it again at the first step |
| Dialog, menu or sheet of a group open, tap for the same and for another group | All closed |
| Question about notifications open | The group opens and asks again there, because it wasn't answered |
| Logged out, then logging in as the same user | The group opens. Also 16 logins with storage of 0, 1, 5 and 100 ms |
| Logged out, then another user who isn't in that group | "This group does not exist, or you are not a member." |
| Two different ones at the same moment | The last one opens, one back to the groups. See the first note |
| The same one twice at the same moment | Opens once for the user: one back to the groups |
| Order A, B, A (R-69) | The second A opens nothing. The tenth-last is still remembered |
| Storage fails, contains nonsense, or takes 1.5 seconds | The group still opens. See the second note |
| Message without a valid group, 12 kinds | Ignored, and a normal one afterwards works |
| Unknown group; an id that isn't a real id | An error message with "Try again"; back works |

"Start a group" and "Join with a code" still work after coming back from a group, and the sheet is closed on the new page.

### Can the tests fail?

Eleven mistakes in a copy, with the tests of `pushService`, the taps, the groups page and the layout. Eight were noticed. Not noticed:

- The app doesn't wait for the login before it handles a tap.
- The newest tap is dropped when ten are already remembered.
- The groups aren't loaded again when returning to the page. That code is older than this story.

The code is right on all three.

### Defects

None. D-18 is still free.

### Missing tests

- **Login (recommended):** in `notificationTap.test.tsx`, open the app with `isInitialized` true and `isAuthenticated` false, and check that `watchNotificationTaps` isn't called. The current test only checks a user who is logged in but not loaded yet.
- **Eleventh tap:** in the R-69 test, tap `n11` again and check that nothing opens.

### Notes, no defects

- **Two different taps at the same moment:** only the second is remembered, because both read the storage before either has written. If Android later gives the first one again, its group opens once more. The taps have to come within the few milliseconds that the storage needs, so by hand this is not expected.
- **Nonsense in the storage** (`{oops`, `null`, `7`, `{}` or empty): it is never replaced, so no tap is remembered from then on. The app only writes valid lists itself, so this is not expected. Starting with an empty list when the value can't be read would solve it.
- **Slow unit tests:** a higher `testTimeout` in the Jest settings would probably stop the failures on the time limit. The cause was not looked into.

### Test assumptions

- TA-19: the native part keeps the last tap until the app clears it, and also sends each tap to the app. This was read in the library's Android code, and the imitation does the same.

### Not checked

- A real phone, except for what the developer reported.
- An extra Jest test with the unchanged `pushService.ts` and the real pages. The first try failed on a mistake in the test setup, and the second was stopped before it gave a result.
- The one failing unit test was not run again alone.
- TalkBack, Expo Go, tapping without a connection, and the deployed website.

### Still to do

| Check | When |
| --- | --- |
| The two test additions above | Optional, before committing |
| **M-90:** the "+" sheet and a tap on a real phone | With the next Android build |
