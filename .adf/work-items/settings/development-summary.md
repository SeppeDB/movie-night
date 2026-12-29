# Development Summary — settings

## Story_030 — Change my settings in one place, with Story_025 — No notifications after logging out

- **Status:** implementation complete, review findings and D-18 fixed; M-91 to M-96 passed (reported by the developer, 2026-12-29). M-97 passed with the Android build of Story_006 to Story_008.
- **Date:** 2026-12-29

### What changed

| Part | Change |
| --- | --- |
| `supabase/011_remove_push_device.sql` (new) | `remove_push_device`: takes a phone off the list, also without a login (ADR011 §2) |
| `pushService.ts` / `.web.ts` | Turning notifications on and off, and taking the phone off the list. Remembers the phone's address and the choice on the phone. Requests for the list run one after the other |
| `useNotificationSetting.ts`, `NotificationSetting.tsx` (new) | The switch |
| `usePushRegistration.ts` | While nobody is logged in, it takes the phone off the list. It updates the list each time the user returns to the app |
| `app/_layout.tsx` | Uses that hook now, instead of the layout for logged-in users, because it is also needed on the login screen |
| `(tabs)/settings.tsx` | Was `profile.tsx`; the tab is called Settings and has a gear. The address in the browser is `/settings` |

### Acceptance criteria

| AC | Covered by |
| --- | --- |
| Story_030, 1 — Profile and settings in one place | `settings.cy.ts`, `settings.test.tsx` |
| Story_030, 2 and 3 — Off, and on again | `pushService.test.ts`, `NotificationSetting.test.tsx`; M-92 |
| Story_030, 4 — Android doesn't allow it | `pushService.test.ts`; M-93 |
| Story_030, 5 — Changed in Android's settings | `NotificationSetting.test.tsx`; M-93 |
| Story_030, 6 — No connection | Both test files; M-94 |
| Story_030, 7 — No switch in the browser | `pushService.test.ts`, `NotificationSetting.test.tsx` |
| Story_025, 1 — Quiet after logging out | `usePushRegistration.test.ts`, `pushService.test.ts`, database check; M-95 |
| Story_025, 2 — Logged out offline | Unit tests: tries again until it works. On the phone after Story_008 |
| Story_025, 3 — Another account | Story_023 (the phone moves to the new account); M-95 |
| Story_025, 4 — Logging out still works when this fails | It happens after logging out, separately |

### Choices

- Logging out doesn't wait for the list. The phone is taken off right after it.
- The choice "off" belongs to the phone, so it also holds for the next account on it.
- When turning on fails halfway, the app takes the phone off the list again the next time the user returns to it.
- When only the answer to turning off gets lost, the switch says "on" while no messages arrive. Returning to the app repairs that (R-71).

### Verification

`npx tsc --noEmit` and `npm test` (38 suites, 305 tests) pass. All 39 browser tests pass with the imitated Supabase. The 7 database checks for the new script and the earlier 36 for notifications pass. Eleven mistakes made on purpose were noticed.

| ID | Step | Expected |
| --- | --- | --- |
| M-91 | Run `supabase/011_remove_push_device.sql` in the SQL Editor | No errors — **Passed** (reported by the developer, 2026-12-29) |
| M-92 | Install the new build. In Settings, turn notifications off, close and open the app, and send a test notification; then turn them on and send another | Only the second one arrives — **Passed** (reported by the developer, 2026-12-29) |
| M-93 | Block notifications in Android's settings and return to the app; then tap the switch, allow them there and return | The switch goes off; Android's question or settings open; the switch goes on — **Passed** (reported by the developer, 2026-12-29) |
| M-94 | Tap the switch in airplane mode | It goes back, with a message — **Passed** (reported by the developer, 2026-12-29) |
| M-95 | Log out and send a test notification; then log in with another account and send one for a group of each account | Nothing after logging out; after that only for the group of the new account — **Passed** (reported by the developer, 2026-12-29) |
| M-96 | Run `npm run e2e` with the real test accounts | All 39 pass — **Passed** (reported by the developer, 2026-12-29) |

### Review resolutions

Source: `code-review.md`: *pass-with-notes*, no blocking findings.

| Finding | Resolution |
| --- | --- |
| R-70 | **Fixed**: a database request, and asking Expo for the phone's address, fail after 15 seconds. This holds for every database request in the app. Test added for the address. |
| R-71 | **Fixed**: the list is updated each time the user returns to the app. Tests changed. |
| R-72 | **Accepted** by the developer as a known limit: when only the category "Voting" is off in Android's settings, the switch still says "on". |
| R-73 | **Fixed**: turning notifications off counts as an answer, so a group no longer explains them. Test added. |
| R-74 | **Fixed**: a test checks that the switch is on the Settings page. |
| R-75 | **Fixed**: a screen reader reads out the message when switching fails. |
| R-76 | **Fixed** in ADR008, ADR011 and the C4-3 diagram. |

Verification: `npx tsc --noEmit` and `npm test` (38 suites, 308 tests) pass. Seven mistakes made on purpose in the changed parts were noticed.

| ID | Step | Expected |
| --- | --- | --- |
| M-97 | With the next Android build: turn the switch off, block notifications in Android's settings, return, tap the switch, allow them there and return. Then send a test notification | The switch is on, and the notification arrives — **Passed** (reported by the developer, 2026-12-29) |

### Test resolutions

Source: `test-results.md`: *pass with notes*, one defect.

| Point | Resolution |
| --- | --- |
| D-18 (low) | **Fixed**: the app keeps the phone's address after taking it off the list, and does that again on every return while nobody is logged in or notifications are off. Test added. |
| Nothing noticed if the time limit for database requests is gone | **Test added**: `src/services/api.test.ts` |
| Nothing noticed if the address is stored after registering | **Test added** in `pushService.test.ts` |
| One unit test went over 15 seconds on a busy computer | **Limit raised** to 60 seconds. It is the first test in its file, which also loads everything |

Verification: `npx tsc --noEmit` and `npm test` (39 suites, 311 tests) pass, and the three mistakes above are now noticed. D-18 was checked with a unit test, not again with the temporary database.
