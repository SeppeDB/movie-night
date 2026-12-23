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
| Story_002 | Pass with open checks | M-12: still logged in after several days |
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
| 2 — Still logged in after several days | **Open** | M-12 not done yet. Automated tests only show that renewal starts and stops with the app |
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
