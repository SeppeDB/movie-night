# Test Results — native-foundation

- **Tester:** testing agent (ADF Core)
- **Date:** 2026-12-23
- **Scope, first round:** Story_011 (uncommitted, after the review fixes), and Story_001, 002, 003, 004 and REF-001 (first test record). Tested on commit `21392d3` plus the uncommitted changes of Story_011.
- **Scope, second round:** Story_012 (uncommitted, after the review fixes), the fixes of D-1, D-3 and D-4, and the open checks of the earlier stories. Tested on commit `9149078` plus the uncommitted changes of Story_012.
- **Update, 2026-12-23:** retest of D-5 and the missing test of Story_012, together with Story_015 on commit `bed6f18`. See "Story_012 — Retest".
- **Not in scope:** Stories 005–008, 010, 013, 014 and 029 (not built), Story_009 (superseded).

## Result

| Story | Result | Still open |
| --- | --- | --- |
| Story_001 | Pass | — |
| Story_002 | Pass | M-12 passed later (reported by the developer, 2026-12-31) |
| Story_003 | Pass | — |
| Story_004 | Pass | — |
| REF-001 | Pass | — |
| Story_011 | Pass | — |
| Story_012 | Pass | — (D-5 is fixed, see the retest) |

No blocking defects. Open: D-2 (low, deferred). D-1, D-3, D-4 and D-5 are fixed. This is test evidence, not a release approval.

## Kinds of evidence

- **Automated:** a test or command run by the testing agent.
- **Observed:** seen by the testing agent in the web export or in the project files.
- **Reported:** a check done by the developer on a real device or browser, taken from `TODO.md` or `development-summary.md`. Not repeated by the testing agent.

## Automated checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npx tsc --noEmit -p cypress` | Pass |
| `npx jest` | Pass: 16 suites, 69 tests, 0 failed (first round: 14 suites, 62 tests) |
| `npm run e2e`, app unchanged (2 runs) | Pass: 3 specs, 8 of 8 tests, both times. Includes the web export |
| `npm run e2e`, app broken on purpose (4 runs) | Failed as it should, see Story_012 |
| `npx expo export --platform android` | Pass (first round only) |

All exports used made-up Supabase values, and every `npm run e2e` used an imitated Supabase with made-up accounts. The Android bundle contains the secure-storage module; the web bundle does not.

## Browser check of the first round: how it was done

The web export was served locally under `/movie-night/`, with an imitated Supabase and a made-up user, at 360, 384 and 412 px wide. The imitated server was extended in a temporary folder with group details, group actions and error situations.

This shows how the app behaves, but **not** that the real Supabase functions and access rules work.

Limits of this browser:
- The service worker does not register, so offline loading and installing could not be tested.
- Animations only progress when a screenshot is taken. Buttons in two sheets first seemed covered; repeating this with real clicks showed they are not.
- Part of the group actions were triggered by script instead of a real click.

## Story_001 — Use the existing features in the Android app

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — Login screen without errors | Pass | Automated: Android export, login screen test. Reported: M-1 |
| 2 — Logging in shows the groups | Pass | Observed in the browser (imitated server). Reported: M-2 |
| 3 — Group actions work as before | Pass | Observed in the browser (imitated server): start, join, wrong code, rename, new code, make owner, remove, leave, delete; a non-owner only sees Invite and Leave. Reported: M-3 … M-6, M-9 |
| 4 — Change display name | Pass | Observed in the browser: saved, toast shown, still there after a refresh. Reported: M-7 |
| 5 — No sideways scrolling or cut-off text, 48 dp targets | Pass | Observed: no sideways scrolling on the screens measured at 360, 384 and 412 px; buttons, rows, tabs and menu items are at least 48 px high, text fields were 45 px (D-1) and are fixed. Automated: `InputField` is at least 48 high. Reported: 48 px measured in the browser. Long names in lists end in "…"; the group page shows the full group name. Automated: safe-area tests. Reported: M-8, M-10 |
| 6 — Tests and type check pass | Pass | Automated |

## Story_002 — Stay logged in after closing the app

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — Still logged in after closing and reopening | Pass | Reported: M-11 (S24, release APK) |
| 2 — Still logged in after several days | Pass | M-12: passed (reported by the developer, 2026-12-31). Automated tests only show that renewal starts and stops with the app |
| 3 — Only in secure storage, also when large | Pass | Automated: 10 storage tests, with secure storage imitated. Observed in the code: the Android client only uses this storage |
| 4 — Rejected login leads to the login screen | Pass | Automated: rejected login is removed at start and on return; no internet keeps it. Observed in the browser: both cases after a refresh. Reported: M-13, M-13b |
| 5 — Sign-in only through `authService` / `useAuthStore` | Pass | Observed in the code: only `authService` uses Supabase Auth |

## Story_003 — Recognise Movie Night on the phone

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — Listed as "Movie Night" with its icon | Pass | Automated: identity tests. Observed: name and package are right in the generated Android project. Reported: M-14 |
| 2 — "M." fully visible with round icons | Pass | Observed: the mark stays within 25.4 % of the image width from the centre; Android's safe zone is 30.6 %. Reported: M-15 |
| 3 — Dark splash screen | Pass | Automated: colour and image in the settings. Observed: `#0B0B0C` in the generated project. Reported: M-16 |
| 4 — "Movie Night" in Settings → Apps | Pass | Observed: app name in the generated project. Reported: M-14 |

M-14 … M-16 were done with the installed release APK (2026-12-23).

## Story_004 — See the familiar film-grain look

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — Subtle grain on every screen | Pass | Observed in the browser on login, Groups, Profile and group page. Reported: M-17 |
| 2 — Every tap reaches the element underneath | Pass | Automated: `pointerEvents: none` on a `View`. Observed in the browser. Reported: M-18 (S24, release APK) |
| 3 — Text stays readable | Pass | Automated: opacity at most 0.08. Reported: M-19 |

M-18 is the real proof for AC2 on Android: an earlier version passed its unit test while blocking all taps.

## REF-001 — Extract reusable UI into components

| Check | Result | Evidence |
| --- | --- | --- |
| Components and toast hook work | Pass | Automated: 16 tests (5 component/hook files and the format helper) |
| Screens still work with them | Pass | Observed in the browser: list, empty state, error with "Try again", members, crown, "you", sheets, toasts |
| Looks the same as before | Pass | Reported: M-20. The old version was not available for comparison here |

## Story_011 — Log in and stay logged in in the browser

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — Logging in shows the Groups tab | Pass | Observed (imitated server). Reported: M-21 with a real account |
| 2 — Still logged in after refreshing or reopening | Pass | Automated: storage tests. Observed: refresh, and closing the tab and opening a new one. Reported: M-21 for reopening the browser |
| 3 — Logging out removes the login | Pass | Observed: browser storage empty, server logout called, login screen shown and still there after a refresh. Reported: M-21 |
| 4 — Subtle grain, everything clickable | Pass | Observed: one grain layer, no CSS grain left, clicks reach the elements underneath. Reported: M-21 |
| 5 — Web export works, Android login unchanged | Pass | Automated: both exports and the Android storage tests; that file is unchanged. Reported: M-22 |

- **Wrong password:** observed, shows "Invalid login credentials" and stores nothing.
- **Unit scenarios of the story:** all covered (save, read, remove, no browser window), plus blocked and full storage.
- **Deployed website:** logging in and installing the web app work. Reported by the developer (2026-12-23).

## Story_012 — Test the main flows in a browser with one command

| AC | Result | Evidence |
| --- | --- | --- |
| 1 — `npm run e2e` runs all tests and they pass | Pass | Automated: 8 of 8 in both runs with the unchanged app, about 50 seconds; the server stops afterwards. Reported: M-24 and M-25 with the real Supabase |
| 2 — No `E2E ` group left; leftovers removed at the next start | **Not fully met** | Automated: a leftover group of both accounts was gone after the run, and the group "Roommates" was kept. When the last test of `groups.cy.ts` fails, its groups stay until the next run (D-5) |
| 3 — Original name restored | **Not fully met** | Automated: "Owner E2E" was restored, also when the run started with the leftover name "Owner E2E [E2E]". When the profile test fails after saving, the test name stays until the next run (D-5) |
| 4 — No passwords of the E2E accounts in the repository | Pass | Observed: Git ignores `cypress.env.json` and never had it committed; the example file has empty values; a search found only the public demo password and made-up test values. The real passwords were not looked at, so they were not searched for literally |
| 5 — Both tabs covered | Pass | Automated: `groups.cy.ts` and `profile.cy.ts` |

**Scenarios of the story:** all have a test that ran: log in, start a group, join with a code, change the name, log out, wrong password, empty and unknown code.

### Can the tests fail?

Yes. Each run below had one or two deliberate mistakes in the app, which were removed afterwards.

| Mistake | Result |
| --- | --- |
| Joining sends a wrong code (2 runs) | Noticed: the tests for joining and for an unknown code fail. The cleanup fails too (D-5) |
| The same, but only for existing codes | Noticed: the join test fails. The cleanup works |
| After a refresh the app shows an old name | Noticed: the profile test fails. The name is not restored (D-5) |
| The new name is not saved in the `profiles` table, which is what other members see (in the first of the two runs above) | **Not noticed:** the profile test passes (see "Missing tests") |

Reported by the developer, not repeated: logging out and the back button broken on purpose, and empty login details.

### Story_012 — Retest (2026-12-23)

The results above are from before the fix of D-5. The fix is described in `development-summary.md`, "Story_012 — Test resolutions".

| Check | Result |
| --- | --- |
| AC2 — No `E2E ` group left, also after a failed test | **Pass.** Automated: joining was broken on purpose. The join test failed, the cleanup passed and no `E2E ` group was left |
| AC3 — Original name restored, also after a failed test | **Pass.** Automated: the name was not saved for other members on purpose. The profile test failed, the cleanup passed and the name was "Owner E2E" again |
| The name other members see is tested | **Pass.** Automated: the same run shows that the profile test now notices this mistake |
| All browser tests with the unchanged app | **Pass.** Automated: 13 of 13, including the 3 of Story_015; a leftover group and name were cleaned up. Reported: M-26 with the real Supabase (10 of 10) |

In the retest the mistakes were made in the imitated Supabase, not in the app.

## Defects

D-1 to D-4 were found in the first round; D-5 comes from Story_012.

| ID | Severity | Story | Problem | How to reproduce | Status |
| --- | --- | --- | --- | --- | --- |
| D-1 | Low | 001 (AC5) | Text fields are 45 px high; the story asks for 48. The course minimum of 44 is met | Open the web version at 360–412 px and measure the email, password, display name, group name or invite code field (`src/components/primitives/InputField.tsx`) | **Fixed.** Automated: `InputField.test.tsx` |
| D-2 | Low | 001; belongs with Story_006/007 | Without a connection to the server, Groups shows the technical text "TypeError: Failed to fetch". "Try again" works | Log in, make Supabase unreachable, refresh the Groups tab | Open, deferred to Story_006/007 |
| D-3 | Low | No AC | Enter in the password field does not log in; only the button does | Fill in email and password in the browser and press Enter | **Fixed.** Automated: `login.test.tsx`, `InputField.test.tsx`. Reported: M-23 |
| D-4 | Low (visual) | No AC | While the "+" sheet closes, its content changes to the "Join with a code" form. Seen in the page content and the code, not in the animation itself | Tap "+", start a group and watch the sheet close (`app/(app)/(tabs)/index.tsx`) | **Fixed.** Automated: `groups.test.tsx`. Reported: M-23 |
| D-5 | Medium | 012 (AC2, AC3) | When the last test of a spec fails, the cleanup after it fails too. `E2E ` groups or the name with ` [E2E]` stay in the account until the next run, which does remove them. The cleanup seems to stop at once instead of waiting until the page has loaded; the exact cause is not known | Groups: let `joinGroup` in `groupService.ts` send `code.slice(1)`. Name: let `getCurrentUser` in `authService.ts` return another name. Run `npm run e2e` with an imitated Supabase and look at the groups and names afterwards. Groups happened in 2 of 2 runs, the name in 1 of 1 | **Fixed.** The cause was Cypress, which doesn't wait for anything in a hook after a failed test; the cleanup is now the last test of each spec. Automated: see the retest. Reported: M-26 |

## Missing tests

- **The name that other members see:** `updateName` saves the name in two places. The profile test only checks the one shown on the Profile tab. Opening a group after the change and checking the member name would cover the other. **Added** and retested (2026-12-23).

## What the tests do not prove

- **Secure storage, app state and Supabase are imitated** in the unit tests. The phone checks are the only proof for the real versions.
- **The login screen test** covers showing the form, switching to sign-up and empty fields. Logging in and a wrong password are covered by the browser tests of Story_012.
- **Rejected login:** no automated test checks that the screens return to login. For logging out, the browser tests do.
- **Group management** (rename, new code, make owner, remove, leave) has no automated test yet; Story_013 plans these. The browser tests only delete and leave groups as cleanup.
- **The browser tests** ran here against an imitated Supabase. Only M-24, M-25 and M-26, reported by the developer, show that they pass with the real one.
- **The grain test** would not notice if the overlay disappeared from the root layout.

## Still to do

| Check | When |
| --- | --- |
| M-12: still logged in after a few days without opening the app | After a few days |
| D-5: let the cleanup also work after a failed test | Done (2026-12-23) |
| D-2: a clear message without internet | Story_006/007 |
| Profile test: also check the name in a group | Done (2026-12-23) |
| Open the installed web app once offline (not reported separately, no AC) | Optional |

---

## Story_006, Story_007 and Story_008 — Working offline

- **Date:** 2026-12-29
- **Scope:** uncommitted, after the fixes of R-77 to R-84, tested on commit `e9b57b6` plus the uncommitted changes. A focused round of four checks.
- **Result:** Pass with notes. No acceptance criterion fails in normal use. Two rare defects of low severity (D-19 and D-20). This is test evidence, not a release approval.

Reported by the developer, before the review fixes: M-97 to M-105. Nothing was sent to the real Supabase, Expo or Firebase.

### Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npx jest`, two shards at the same time, 45 suites | Pass: 390 tests |
| All browser tests, on a new web build, imitated Supabase | Pass: 42 tests |
| The app's services, stores and `useCachedData` with the real Supabase library, random flows | 1 of 450 wrong: D-19. See "Random flows" |
| Extra browser checks | Pass, with one observation. See "Extra browser checks" |
| Mistakes made on purpose, in a copy | 7 of 8 noticed. See "Can the tests fail?" |

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| Story_006, 1 and 2 — Banner | Pass | Observed: browser tests and screenshots, also on the login, voting and search pages. Reported: M-98 |
| Story_006, 3 — Actions say that they need a connection | Pass | Observed: unit and browser tests. Reported: M-99 |
| Story_006, 4 — Connection drops during an action | Pass, except changing the name (R-80, accepted) | Observed: extra browser checks. Reported: M-101 |
| Story_006, 5 — Log out offline | Pass | Observed: browser tests, 284 times in the flows. Reported: M-102 |
| Story_007, 1 — Groups and profile offline | Pass | Observed: browser tests. Reported: M-98 |
| Story_007, 2 — Opened offline | Pass | Observed: flows, also 2 hours later. Reported: M-100 |
| Story_007, 3 — Group that was never opened | Pass | Observed: unit tests. Reported: M-99 |
| Story_007, 4 — Latest data when the connection returns | Pass, sometimes up to a minute late | Observed: flows. See the notes. Reported: M-98 |
| Story_007, 5 — Only your own data | Pass | Observed: flows. Reported: M-103 |
| Story_008, 1 — Log out online | Pass | Observed: flows, the login was ended on the server |
| Story_008, 2 — Log out offline | Pass | Observed: browser tests, flows. Reported: M-102 |
| Story_008, 3 — Another account | Pass | Observed: flows. Reported: M-103 |
| Story_008, 4 — Login screen after opening again | Pass | Observed: flows, browser tests. Reported: M-102 |
| Story_008, 5 — Nothing left in the browser | Pass | Observed: browser test, with one tab |

The time limit works (D-12): without an answer, the error appears after 15 seconds. The technical text of D-2 no longer appears.

### Random flows

Only the storage, the connection signal, the network, the clock and the screens were imitated. The imitated server renews, ends and refuses logins, and gives an empty list to a request without a login.

Each flow had 40 random steps: log in as A or B, log out, go offline or online (with a late signal), the server ends the login, data changes, change the name, open a group, go to the background, wait up to 2 hours, and close and open the app, also 2 hours later. After that everything worked again.

| Check | Result |
| --- | --- |
| 450 flows, 1,958 requests that were slow, lost, refused with a server error, or without an answer | 449 right, 1 wrong (D-19) |
| Logged in exactly when they should be | Yes, except D-19 |
| Data of another user on the page or in the saved data | Never |
| Something left after logging out (424 times online, 284 times offline) | Never |
| Good saved data replaced by empty data | Never |
| The latest data after everything worked again | Always. 13 flows took more than 5 seconds, the longest 60 |
| The same with answers "too many requests" (429), 100 flows | **24 wrong: D-20** |
| Can this check fail? Six mistakes on purpose, 60 flows each | Yes, all six were noticed |

An earlier run of 600 flows, without closing the app for 2 hours, gave no wrong login and no wrong data. In one of those flows a request went out without a login. Its answer wasn't shown or saved. The exact cause was not looked into.

### Extra browser checks

| Situation | Result |
| --- | --- |
| Offline while a dialog is open (start voting, delete group), then confirm | The dialog closes with "You're offline…". Afterwards it can be opened and used again |
| The connection drops while "Start voting" is on its way | The dialog closes with "Something went wrong. Check your connection and try again.". Nothing stays locked |
| Offline in a sheet (rename, new code, new group) | Renaming and a new group: the message is in the sheet, the text stays, and it works when online again. New code: the sheet closes with a message |
| No answer when opening Groups with saved data | Saved groups after 2.1 seconds, the error after 15.1 seconds. The groups stay |
| Error 500, as JSON or as a web page | Saved groups with an error; "Try again" works |
| Error 503 with a database code | An error **without** the saved groups: see the notes |
| Offline on the voting page | The film stays, with a message. Also after opening the page offline. Voting works when online again |
| Offline on the search page | A message for searching and for adding a film. "Try again" works when online again |
| Banner and message at 360, 384 and 412 px, on Groups, a group, Settings and login | Looked at the screenshots: nothing overlaps the banner, no text is cut off, no sideways scrolling |

### Can the tests fail?

Noticed: saving for a user who is gone, an old answer replacing a newer one, a refused group that stays saved, not renewing the login when the connection returns, every error counted as a lost connection, logging out when the server doesn't answer, and deleting a group offline.

Not noticed: `logout` doesn't wait until the saved data is removed (`useAuthStore.ts`). This matters little: it only makes a difference when the app is stopped right then, and the next start removes the data too (R-83).

### Defects

**D-19 — A late check of the old login logs out the new one** (low, open)

- **Steps:** 1. Return to the app with a slow connection. The app asks the server whether the login is still accepted, and that request is delayed. 2. Log out. 3. Log in again, with the same or another account. 4. The delayed request now reaches the server, which says that the old login has ended.
- **Expected:** the new login stays.
- **Actual:** the new login is removed from the phone, and the login screen appears without a reason. Logging in again works.
- **How often:** 8 of 8 when the request is delayed by 12 seconds on purpose, and 1 of 450 random flows. All of this has to happen within the time limit of 15 seconds.
- **Cause:** `confirmSessionWithServer` in `authService.ts`, and the Supabase library itself, remove whatever login is stored at that moment. They don't check that it's the one they asked about.
- **Test setup?** The delay is imitated, and was not seen on a phone. The app code and the library are real.
- **Simplest fix:** accept it as a known limit. A check in the app alone isn't enough, because the library also removes the login.

**D-20 — "Too many requests" logs the user out** (low, open)

- **Steps:** 1. Be logged in. 2. Open the app. The server answers 429 (too many requests) to the check of the login, or to renewing an expired login.
- **Expected:** still logged in. The server only asks to wait; it didn't refuse the login.
- **Actual:** the login screen appears. The login and the saved groups are removed from the phone.
- **How often:** always: 1 answer is enough, tried once for each of the two requests. 24 of 100 random flows with many of these answers.
- **Cause:** `confirmSessionWithServer` in `authService.ts` treats every answer except a lost connection or a server error as "refused". For renewing an expired login, the library does the same. The check exists since Story_002; removing the saved groups is new.
- **Test setup?** The answer is imitated. Whether the real Supabase gives it in normal use was not tested; for a small app it isn't expected.
- **Simplest fix:** only log out when the server answers 401 or 403. That solves the check, but not the renewing inside the library.

### Missing tests

- **Another reason than a refused login (recommended with a fix of D-20):** a 429 answer to the check keeps the login.
- **Error 500 with saved groups (optional):** a browser test that the saved groups stay on the page.

### Notes, no defects

- **Up to a minute without data after opening the app offline:** the review resolution of R-78 calls this "a shorter wait". Measured, when the login needs renewing: online again after 3 seconds, 1 second; after 20 seconds, 6 seconds; after 28 seconds, **59 seconds**; after 50 seconds, 37 seconds; after 90 seconds, 2 seconds. Meanwhile the saved groups stay, with "Something went wrong. Check your connection and try again.", and "Try again" doesn't help. It solves itself.
- **Error with a database code:** when the server answers quickly with a code, such as 503 with `PGRST002`, the page shows only the error and not the saved groups. The saved groups aren't lost. The phone isn't offline then, so this isn't against an AC.
- **Red border:** the message on the group page has no red border, on the other pages it has. The group page uses one style for all its messages.

### Test assumptions

- TA-22: the imitated server treats logins like the real one: a renewal whose answer got lost may be repeated with the old token.
- TA-23: in the browser, the signal `navigator.onLine` was imitated. Requests were blocked separately.

### Not checked

- A real phone after the review fixes, TalkBack, and the real Supabase.
- Two browser tabs at the same time (R-77), and Safari or Firefox.
- Notifications together with logging out offline: these flows left them out.
- Larger text sizes, and the layout on Android itself.
- Storage on the phone that is full or fails.

### Still to do

| Check | When |
| --- | --- |
| Decide on D-19 and D-20: fix or accept | Before committing |
| M-106 | With the next Android build |
| M-107: after more than an hour, open the app in airplane mode, wait half a minute, and turn airplane mode off. Expected: the saved groups stay, and the groups load by themselves within about a minute | With the next Android build |

## Story_005 — Share a group invite through my phone's apps

- **Date:** 2026-12-29
- **Depth:** light round in the development session, without a separate tester: one screen, no database change.
- **Result:** pass

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npm test` | 45 suites, 400 tests pass |
| Browser tests, imitated Supabase | 43 pass, one of them new for this story |
| Mistakes made on purpose | 6 of 6 noticed |
| Phone: share, cancel, new code (M-109, M-110) | Passed (reported by the developer) |

| AC | Result |
| --- | --- |
| 1 Share sheet with the text | Met: tests; M-109 |
| 2 Cancel changes nothing | Met: tests; M-109 |
| 3 Sharing fails | Met: screen test, with an imitated error |
| 4 New code | Met: tests; M-110 |
| 5 Browser without sharing | Met: screen and browser test |

Not checked: a real browser's share dialog (Cypress can't operate it), and `npm run e2e` with the real accounts (M-111).

## Story_029 — Use the app with a screen reader

- **Date:** 2026-12-29
- **Depth:** light round in the development session, without a separate tester: labels and one colour, no database change.
- **Result:** pass with notes: TalkBack itself is still to do (M-112).

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npm test` | 46 suites, 427 tests pass |
| Browser tests, imitated Supabase | 47 pass, 4 of them new for this story |
| Mistakes made on purpose | 9 noticed, one of them after making its test stricter |
| Look | Four screens at 384 px wide: no visible difference |

| Screen | Every control has a name (browser) |
| --- | --- |
| Login | Pass |
| Groups tab, sheet to start a group | Pass |
| Settings | Pass; the notification switch only exists on the phone and has a unit test |
| Group page, menu, Invite friends, member sheet, dialog | Pass |
| Suggest a film, with results | Pass |
| Voting | Pass |

| AC | Result |
| --- | --- |
| 1 Label and role | Met: tests |
| 3 Errors passed on by themselves | Met; on Android confirmed by the developer with TalkBack (R-87, 2026-12-31) |
| 5 States | Met: tests |
| 7 Contrast | Met: calculated, at least 4.7:1 |

Not checked: TalkBack, a screen reader in a browser. Out of scope (DEC-030): the largest font size and using only the keyboard.

## REF-002 — Calmer group page

- **Date:** 2026-12-31
- **Depth:** light round in the development session, without a separate tester: one screen split in two, no database change.
- **Result:** pass

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npm test` | 47 suites, 436 tests pass |
| Browser tests, imitated Supabase | 47 pass |
| Mistakes made on purpose | 7 of 7 noticed |
| Look at 360 px wide | Buttons above the films; members page and owner options as before |
| M-114 | Passed (reported by the developer) |

Checked afterwards by the developer: the new layout on a real phone, and `npm run e2e` with the real accounts (M-115), all 47 pass (2026-12-31).

**Try-out by someone else (2026-12-31):** a friend of the developer downloaded the APK and was given a run-through of the app. Everything worked, and the notifications arrived (reported by the developer). Which other separate phone checks this covered wasn't reported, so they stay open in `TODO.md`.

### D-21 — TalkBack reads the poster of the winner as "unlabeled"

- **Found by:** the developer, on the phone with TalkBack (2026-12-31). **Severity:** low.
- **Cause:** `FilmPoster` was meant to be skipped by screen readers, but the image wasn't hidden (missed in Story_029).
- **Fix:** `aria-hidden` on the image. This also covers the film lists and the voting page. Test added, which fails without the fix.
- **Checks:** 437 unit tests and 47 browser tests (imitated Supabase) pass. M-116 on the phone passed (reported by the developer, 2026-12-31).
