# Code Review — settings

## Story_030 — Change my settings in one place, with Story_025 — No notifications after logging out

Reviewed on 2026-12-29 against the uncommitted working tree on top of `8f39698` (`git diff HEAD` and the new files).

**Files reviewed:** `supabase/011_remove_push_device.sql`, `src/services/pushService.ts`, `pushService.web.ts`, `src/hooks/usePushRegistration.ts`, `useNotificationSetting.ts`, `useNotificationTaps.ts`, `src/components/NotificationSetting.tsx` and their tests, `app/_layout.tsx`, `app/(app)/_layout.tsx`, `app/(app)/(tabs)/_layout.tsx`, `settings.tsx`, the changed tests in `__tests__/screens/` and `cypress/e2e/`, `README.md` and the changed ADF documents; for context ADR011, `010_notifications.sql`, `NotificationPrompt`, `authService`, `useAuthStore`, `api.ts`, `public/sw.js`, `deploy.yml`, and the source of `expo-notifications`, `expo-modules-core`, `expo/fetch`, React Native's network code and Supabase's libraries

**Positive signals**
- **Order:** adding the phone to the list and taking it off happen one after the other. A slow registration that does finish can't undo logging out.
- **Lost answers:** the address is saved before the request, so the app can always take the phone off later.
- **App closed halfway:** the choice "off" is saved first. The next start finishes the work, in both directions.
- **Logging out** never waits for the list, so it still works when that fails.
- **Database:** the new function can only remove one exact address, and the list itself stays closed.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-70 | Non-blocking (fix strongly recommended) | `src/services/pushService.ts:48-52`, `109`, `115`, `129`; `src/services/api.ts:22` | One request that never gets an answer blocks everything behind it, until the app is restarted. The requests have no time limit: React Native's network client sets all its limits to 0, `expo/fetch` uses that client, and the app sets no limit for Supabase. Scenario: the connection drops without an error while the phone is being registered, and the member then logs out. Taking the phone off the list waits forever, so the phone keeps getting notifications of that account. Returning to the app doesn't help, and the next login isn't registered either. The same happens with the switch: it shows "off" and can't be tapped, while the phone is still on the list. Reproduced in a temporary Jest test: after logging out, 0 new requests and still on the list. How often a real phone gets no error at all was not tested. | Give both requests a time limit. For Supabase: `db: { timeout: 15000 }` in `createClient`; tried, a hanging request ends with an error. This applies to every database request of the app, which is also useful. For Expo: a `Promise.race` with a timer around only `getExpoPushTokenAsync`. Don't put it around the whole change: the old one could then still register the phone later. Tried in the copy: logging out and the switch then continue. Add a test. |
| R-71 | Non-blocking (fix recommended) | `src/hooks/usePushRegistration.ts:25`, `30`, `40` | The switch can say "on" while the phone is not on the list, until the app is restarted. After one successful registration the hook never tries again, even when the switch took the phone off the list later. Scenario 1: the app starts with notifications on. The member turns the switch off, and blocks notifications in Android's settings. Later they tap the switch, Android's settings open, they allow it and return. The switch says "on", but nothing registers the phone. Reproduced in Jest. This fits Android 12 and older. On Android 13+, Android may close the app when notifications are blocked, and then the new start repairs it; not checked. M-93 doesn't find this, because the switch was not turned off first. Scenario 2, on every Android version: the answer to turning off gets lost. The summary names this one and accepts it until the next start, but an app can stay in memory for days. | Leave out `isDone` and update each time the user returns. This is simpler and solves both; tried in the copy. It costs a few small requests per return while logged in, and none while logged out. The two tests that expect no new attempt after success need a change. Add scenario 1 as a test. |
| R-72 | Non-blocking | `src/services/pushService.ts:150-154` | The switch doesn't notice that only the category "Voting" is turned off in Android's settings. Scenario: a member turns off "Voting" there, for example by holding a notification. The switch still says "on", but no notification appears (BR-SETTINGS-003). By reading: `granted` only looks at the permission of the app, not at the category. Not seen on a phone. | In `areNotificationsOn`, also check that `getNotificationChannelAsync('voting')` doesn't have importance `NONE`, and let `turnOnNotifications` open Android's settings in that case. Or accept it, and write it down as a known limit. |
| R-73 | Non-blocking (small) | `src/services/pushService.ts:162-170`, `src/components/NotificationPrompt.tsx:30` | "Turn on" in the explanation dialog of a group can do nothing. Scenario: notifications were allowed without the dialog, as on Android 12 and older. The member turns the switch off, and later also blocks notifications in Android. Opening a group then shows the dialog, although the member already chose. After "Turn on" and allowing it, the phone is still not registered, because the choice "off" stays. Reproduced in Jest. The switch does show "off", so it tells the truth. | Call `rememberAsked()` in `turnOffNotifications` too: who uses the switch doesn't need the dialog. One line; tried in the copy, the dialog no longer appears. |
| R-74 | Non-blocking (small) | `__tests__/screens/settings.test.tsx`, `app/(app)/(tabs)/settings.tsx:84` | No test notices when the switch is missing from the Settings page. Tried: without `<NotificationSetting />`, all 94 tests of the screens and the switch still pass. The browser tests can't notice it, because there is no switch there. | In `settings.test.tsx`, mock `pushService` so that `areNotificationsOn` gives `true`, and expect the switch. |
| R-75 | Non-blocking (small) | `src/components/NotificationSetting.tsx:40-42` | A screen reader isn't told about the message when switching fails. The text appears below the switch without `accessibilityLiveRegion`, which `Toast` does have. A TalkBack user has to find it by swiping on. By reading; not tried with TalkBack. | Add `accessibilityLiveRegion="polite"` to the message. Errors under input fields have the same gap; those can wait for Story_029. |
| R-76 | Non-blocking (documents) | `ADR011-push-notifications.md:39`, `ADR008-…:60`, `C4-3-app-components.drawio` | Three architecture documents are behind. ADR011 says that after the first question notifications are "changed in Android's settings", without the switch. ADR008 still names `profile.cy.ts`, and the C4-3 diagram the "Profile tab". | Update these lines. Older story texts and reports may keep "Profile": they describe that moment. |

**AC coverage**

| AC | Result |
| --- | --- |
| Story_030, 1 — Profile and settings in one place | Met: `settings.cy.ts`; the switch on the page: see R-74 |
| Story_030, 2 — Off, also after opening the app again | Met: tests; M-92. With a request that never ends: see R-70 |
| Story_030, 3 — On again | Met: tests; M-92. Through Android's settings: see R-71 |
| Story_030, 4 — Android's question or settings | Met: tests; M-93 |
| Story_030, 5 — Changed in Android's settings | Met for the app as a whole: tests; M-93. Only the category "Voting": see R-72 |
| Story_030, 6 — No connection | Met: tests; M-94 |
| Story_030, 7 — No switch in the browser | Met: tests |
| Story_025, 1 — Quiet after logging out | Met: tests, database check; M-95. Exception: see R-70 |
| Story_025, 2 — Logged out offline | Met in unit tests; on a phone after Story_008 |
| Story_025, 3 — Another account | Met: tests; M-95 |
| Story_025, 4 — Logging out still works | Met: it happens after logging out |

**Checks run in this review:** `npx tsc --noEmit` pass. `npx jest`: all 305 tests pass, in two shards at the same time. The 7 database checks for the new script pass on a temporary Postgres: with and without a login, strange addresses, running the script twice, and the list staying closed. R-70, R-71 and R-73 were reproduced in a temporary copy, and their fixes tried there. With the fix for R-71, only the two tests that expect no new attempt fail.

Judged by reading, and right:
- **`remove_push_device` without a login:** safe enough. An address is long and random and can't be read through the app. Who knows one can only stop notifications, and the next start of the app repairs that.
- **Accounts and rejected logins:** a login rejected by the server also takes the phone off the list. A registration that is still waiting after logging out is refused by the database.
- **Phone's storage fails:** when the address can't be saved, the phone isn't registered, so it never gets lost on the list.
- **Hook in the root layout:** does nothing in the browser, Expo Go and on iOS. On the login screen it sends nothing when there is no address. It waits until the stored login is read.
- **Switch:** the right role, state and label, 48 dp high, and the round knob has enough contrast. The Settings tab stays loaded, so leaving it while busy is no problem.
- **Rename:** the app, service worker and manifest have no links to `/profile`. An old bookmark shows Expo's "Unmatched Route" page; fine for a page that only existed during development.

Not checked: a real phone, TalkBack, and `npm run e2e`. M-90 to M-96 are taken from the developer's report. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 7 non-blocking)

**Next action:** fix R-70 and R-71 with tests. R-73, R-74 and R-75 are a few lines and can go along. Decide on R-72: fix it or accept it.
