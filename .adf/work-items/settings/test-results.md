# Test Results — settings

## Story_030 — Change my settings in one place, with Story_025 — No notifications after logging out

- **Date:** 2026-12-29
- **Scope:** uncommitted, after the fixes of R-70 to R-76, tested on commit `8f39698` plus the uncommitted changes. A focused round of four checks.
- **Result:** Pass with notes. No acceptance criterion fails in normal use. One rare defect of low severity (D-18). One unit test went over the time limit in the complete run, and passed alone. This is test evidence, not a release approval.

Reported by the developer, before the review fixes: M-91 to M-96. Nothing was sent to the real Supabase, Expo or Firebase.

### Checks

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npx jest`, two shards at the same time, 38 suites, 308 tests | **No complete pass:** 307 passed, 1 failed on the time limit of 15 seconds (`NotificationPrompt`, "explains first", Story_023). Other test programs ran for part of that time. Run again alone, that file passes (4 tests) |
| All browser tests, on a new web build, imitated Supabase | Pass: 39 tests |
| Database with parallel connections, temporary PostgreSQL 18 | Pass, with one observation: see "Database" |
| App and database together, 250 random flows | Pass: see "App and database" |
| The same with requests that arrive after the app gave up, 150 random flows | **21 wrong: D-18** |

### Acceptance criteria

| AC | Result | Evidence |
| --- | --- | --- |
| Story_030, 1 — Profile and settings in one place | Pass | Observed: browser tests, unit test for the switch on the page |
| Story_030, 2 — Off, also after opening the app again | Pass, except D-18 | Observed: flows with restarts. Reported: M-92 |
| Story_030, 3 — On again | Pass | Observed: flows. Reported: M-92 |
| Story_030, 4 — Android's question or settings | Pass | Observed: unit tests. Reported: M-93 |
| Story_030, 5 — Changed in Android's settings | Pass | Observed: flows and unit tests. Reported: M-93. Known limit: R-72 |
| Story_030, 6 — No connection | Pass | Observed: unit tests. Reported: M-94 |
| Story_030, 7 — No switch in the browser | Pass | Observed: browser and unit tests |
| Story_025, 1 — Quiet after logging out | Pass, except D-18 | Observed: flows. Reported: M-95 |
| Story_025, 2 — Logged out offline | Partly | Observed: a removal that failed after logging out is done later. Logging out offline itself waits for Story_008 |
| Story_025, 3 — Another account | Pass | Observed: flows, database. Reported: M-95 |
| Story_025, 4 — Logging out still works | Pass | Observed: removal lost, refused or without an answer |

### Database

| Situation | Result |
| --- | --- |
| 600 rounds: two starts, removing, registering and moving the same phone, and removing an old phone, within 5 ms | Every voting started exactly once. No deadlocks, and no "not sent" warnings. Longest start: 60 ms |
| Overlap in those rounds | Removing with registering or moving: 395 rounds. Removing with starting: 459 rounds |
| Who comes last decides | Right in all 263 rounds where one change clearly came last |
| 14 situations with one transaction held open | Right, except the observation below |
| Rights of anon and logged-in users | No reading, adding, changing or deleting in the table, and no `notify_voting_started`. Anon can only call `remove_push_device`; registering needs a login |

**Observation:** a phone that is new on the list is being registered, and is removed before that is saved. The removal then finds nothing and doesn't wait, so the phone stays on the list. The app normally prevents this by doing one after the other. D-18 is the exception.

### App and database

The real `pushService.ts`, `usePushRegistration.ts`, login store and Supabase library, with a real Postgres behind the imitated Supabase. Only the native part of Expo and React Native was imitated. The time limit was 150 ms instead of 15 seconds.

After each flow the connection was good again and the user returned to the app once.

| Check | Result |
| --- | --- |
| 250 flows of 9 random steps: log in, log out, off, on, block, allow, return, restart. 864 faults (slow, refused, lost, no connection, no answer), 524 stops of the app | The list was right in 243. In the other 7 notifications were blocked in Android: see the notes |
| What the switch is based on (`areNotificationsOn`) | Always right |
| Chosen situations, 5 times each: no answer, answer lost or refused, app stopped while logging out, turning off or turning on, and another account | Always right |
| Can this check fail? The queue in `pushService.ts` removed on purpose | Yes: 3 of 150 flows wrong |

### Can the tests fail?

Six mistakes in a copy. Four were noticed. Not noticed:

- The address is saved after the request instead of before it. This only matters when the app is stopped before the answer comes.
- The time limit for database requests is gone (`db: { timeout }` in `api.ts`, R-70).

The code is right on both.

### Defects

**D-18 — The phone can stay on the list when a registration arrives very late** (low, open)

- **Steps:** 1. Log in with notifications allowed. The request to register gets no answer within 15 seconds, but is still on its way. 2. Log out, or turn the switch off. The removal succeeds. 3. The old request reaches the database after that.
- **Expected:** the phone is not on the list.
- **Actual:** the phone is on the list for the old account. The app has forgotten the address after the removal, so returning to the app doesn't repair it. After logging out, it lasts until somebody logs in. With the switch off, it lasts until the switch is turned on and off again. Otherwise the phone drops off after 60 days.
- **How often:** 10 of 10 when the delay is made on purpose (5 for logging out, 5 for the switch), and 21 of 150 random flows with such delays. Never without such a delay (0 of 250). How often it happens on a real phone is unknown; it is expected to be very rare.
- **Cause:** after the time limit (R-70), the app continues with the removal, but it can't know whether the old request still arrives. The database accepts it, because an access token stays valid for a while after logging out.
- **Test setup?** The delay is imitated, and was not seen on a phone. The order of the requests and the result in the database are real.
- **Simplest fix:** when a registration got no answer, keep the address after the removal, so the next return to the app removes it once more. Accepting it as a known limit is also reasonable.

### Missing tests

- **Address saved first (recommended):** check that the address is already stored at the moment `register_push_device` is called.
- **Time limit (recommended):** check that `createClient` gets `db: { timeout: 15000 }`.

### Notes, no defects

- **Blocked in Android while logged in:** the phone stays on the list for its own account (7 of 250 flows). Android shows nothing, so the user doesn't notice, and logging out still removes it.
- **Starting while a phone is being removed:** the voting can still send one message to that phone, if it read the list just before.
- **Slow unit test:** the same test also went over the limit in the round of Story_024, when that was 5 seconds. The cause was not looked into.

### Test assumptions

- TA-20: a short time limit of 150 ms behaves like the real one of 15 seconds. Only the number was changed.
- TA-21: asking for the phone's address also calls the listener for new addresses, as R-64 describes. The imitation does the same.

### Not checked

- A real phone after the review fixes, TalkBack, Expo Go and the deployed website.
- Real delays on a mobile network, and the time limits of the real Supabase.
- A phone that gets a new address, together with the database.
- The switch on the screen together with the database: the flows used its functions, not the component.

### Still to do

| Check | When |
| --- | --- |
| Decide on D-18: fix or accept | Before committing |
| The two missing tests | Optional, before committing |
| M-97 | With the next Android build |
| Logging out offline on the phone (Story_025, 2) | After Story_008 |
