# Test Results — native-foundation

- **Tester:** testing agent (ADF Core)
- **Date:** 2026-12-23
- **Scope:** Story_011 (uncommitted, after the review fixes), and Story_001, 002, 003, 004 and REF-001 (first test record). Tested on commit `21392d3` plus the uncommitted changes of Story_011.
- **Not in scope:** Stories 005–008, 010, 012–014 and 029 (not built), Story_009 (superseded).

## Result

| Story | Result | Still open |
| --- | --- | --- |
| Story_001 | Pass with open checks | AC5: text fields are 45 px high in the browser instead of 48 (D-1); their height on Android was not measured |
| Story_002 | Pass with open checks | M-12: still logged in after several days |
| Story_003 | Pass with open checks | M-14 … M-16 on the phone: name, icon and splash |
| Story_004 | Pass | — |
| REF-001 | Pass with open checks | M-20: visual comparison on the phone |
| Story_011 | Pass with open checks | Installing the web app from the deployed website, after merging to `main` |

No blocking defects. Four low-severity defects, listed below. This is test evidence, not a release approval.

## Kinds of evidence

- **Automated:** a test or command run by the testing agent.
- **Observed:** seen by the testing agent in the web export or in the project files.
- **Reported:** a check done by the developer on a real device or browser, taken from `TODO.md` or `development-summary.md`. Not repeated by the testing agent.

## Automated checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npx jest` | Pass: 14 suites, 62 tests, 0 failed, 0 skipped |
| `npx expo export --platform web` | Pass |
| `npx expo export --platform android` | Pass |

Both exports used made-up Supabase values. The Android bundle contains the secure-storage module; the web bundle does not.

## Browser check: how it was done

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
| 5 — No sideways scrolling or cut-off text, 48 dp targets | **Not fully met** | Observed: no sideways scrolling on the screens measured at 360, 384 and 412 px; buttons, rows, tabs and menu items are at least 48 px high, but text fields are 45 px (D-1). Long names in lists end in "…"; the group page shows the full group name. Automated: safe-area tests. Reported: M-8, M-10 |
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
| 1 — Listed as "Movie Night" with its icon | **Open on the phone** | Automated: identity tests. Observed: name and package are right in the generated Android project. M-14 not reported |
| 2 — "M." fully visible with round icons | **Open on the phone** | Observed: the mark stays within 25.4 % of the image width from the centre; Android's safe zone is 30.6 %. M-15 not reported |
| 3 — Dark splash screen | **Open on the phone** | Automated: colour and image in the settings. Observed: `#0B0B0C` in the generated project. M-16 not reported |
| 4 — "Movie Night" in Settings → Apps | **Open on the phone** | Observed: app name in the generated project. M-14 not reported |

These checks no longer have to wait for Story_010: the release APK used for M-11 … M-19 is enough.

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
| Looks the same as before | **Open** | M-20 not reported. The old version was not available for comparison here |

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

## Defects

None of these come from Story_011.

| ID | Severity | Story | Problem | How to reproduce |
| --- | --- | --- | --- | --- |
| D-1 | Low | 001 (AC5) | Text fields are 45 px high; the story asks for 48. The course minimum of 44 is met | Open the web version at 360–412 px and measure the email, password, display name, group name or invite code field (`src/components/primitives/InputField.tsx`) |
| D-2 | Low | 001; belongs with Story_006/007 | Without a connection to the server, Groups shows the technical text "TypeError: Failed to fetch". "Try again" works | Log in, make Supabase unreachable, refresh the Groups tab |
| D-3 | Low | No AC | Enter in the password field does not log in; only the button does | Fill in email and password in the browser and press Enter |
| D-4 | Low (visual) | No AC | While the "+" sheet closes, its content changes to the "Join with a code" form. Seen in the page content and the code, not in the animation itself | Tap "+", start a group and watch the sheet close (`app/(app)/(tabs)/index.tsx`) |

## What the tests do not prove

- **Secure storage, app state and Supabase are imitated** in the unit tests. The phone checks are the only proof for the real versions.
- **The login screen test** covers showing the form, switching to sign-up and empty fields. Logging in and a wrong password have no automated test.
- **No automated test** checks that the screens return to login after logging out or a rejected login. Only the separate steps are tested.
- **Groups, Profile and the group page** have no automated screen tests, and `groupService` has none either. Stories 012 and 013 plan browser tests for these flows.
- **The grain test** would not notice if the overlay disappeared from the root layout.

## Still to do

| Check | When |
| --- | --- |
| M-12: still logged in after a few days without opening the app | After a few days |
| M-14 … M-16: name, icon, round icon and splash on the phone | Now, with the installed release APK |
| M-20: compare the screens with how they looked before | Now, on the phone |
| D-1: decide between 48 px fields and accepting 45 px | Before Story_001 is fully closed |
| Install the web app from the deployed website, and open it once offline | After merging to `main` |
