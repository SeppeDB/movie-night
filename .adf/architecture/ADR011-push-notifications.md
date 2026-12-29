# ADR011 — Push notifications with Expo, sent by the database

- **Status:** Accepted
- **Date:** 2026-12-23
- **Work item:** `movie-nights`
- **Traceability:** CAP-013, INT-NOTIFY-001, INV-NOTIFY-001, BR-NOTIFY-001…005, BR-START-003, AF-NOTIFY-001…005, NFR-SEC-004, NFR-TEST-004, C-9, C-12, DEC-016, DEC-021, DEC-023, OQ-010, OQ-011

## Context

- Members must be notified when voting starts, also when the app is closed (DEC-021). On Android this requires Firebase Cloud Messaging (FCM).
- A failed notification never stops the voting (OQ-010).
- `expo-notifications` does not support remote notifications in **Expo Go on Android** and has no documented web support.

## Decision

### 1. Route

```text
Owner: start_voting() in the database
   → pg_net (HTTP from PostgreSQL, after the change is saved)
   → Expo Push Service → FCM → phones of the other members
```

- `start_voting` collects the addresses of all current members except the owner and hands one request to `pg_net`, in batches of at most 100 messages (Expo's limit).
- `pg_net` sends only after the transaction is saved, so nobody is notified about a voting that didn't start. The call is wrapped so that an error in it cannot undo the start (BR-START-003).
- `start_voting` succeeds once per night, so each phone gets one notification per night.
- Message: the group's name as title, a short text, channel `voting`, high priority, and the group's id as data. No votes or film titles.

### 2. Phone addresses

- New table `push_devices` (`token` as primary key, `user_id`, `updated_at`), closed off like the tables in ADR009.
- `register_push_device(token)` links the phone to the logged-in user and replaces a previous user (INV-NOTIFY-001). The app calls it whenever it starts with a logged-in user and permission, and when the address changes.
- `remove_push_device(token)` works **without a login**, because knowing the token is proof enough. The app keeps its own token in `expo-secure-store`. If that token is still there while nobody is logged in, for example after logging out offline, the app removes it as soon as it can.
- Addresses that haven't been renewed for 60 days are skipped and deleted when voting starts.

### 3. In the app

- `src/services/pushService.ts` (Android) and `pushService.web.ts` (does nothing) share one interface (ADR008 §2). In Expo Go the Android version reports "not supported" and does not load `expo-notifications`, so daily development keeps working there.
- **Permission:** the first time a member opens a group, the existing `Dialog` explains in one sentence what it is for. Only after "Allow" does Android's own dialog follow. The app asks once; after that it is changed with the switch in Settings (Story_030) or in Android's settings.
- The `voting` channel is created before asking, because Android 13+ requires it.
- **Tapping** opens `/group/<id>`. This is handled in the logged-in layout, `app/(app)/_layout.tsx`, both when the app was closed and when it was running. The id is only used to open the group; the database still checks membership.
- With the app open, the notification is shown as a banner too.

### 4. Accounts and configuration

| What | Where | Secret? |
| --- | --- | --- |
| Expo project id | `app.json` → `extra.eas.projectId` (`npx eas-cli init`) | No |
| `google-services.json` for `be.ucll.movienight` | Project root, `android.googleServicesFile` | No, Expo's docs allow committing it |
| FCM V1 service account key | Uploaded to the Expo project's credentials | **Yes**, never in the repository (add its name to `.gitignore`) |
| Notification icon (white on transparent) and colour | `expo-notifications` plugin in `app.json` | No |

## Alternatives considered

| Option | Why not |
| --- | --- |
| Edge Function that starts the voting and sends | If the function is down, the voting can't start; also needs the secret key. |
| The owner's app calls a send function afterwards | Nothing is sent when the owner loses connection in between, and it could be called again and again. |
| Database webhook → Edge Function → Expo (Supabase's example) | Reliable, but two extra parts. **Fallback** if `pg_net` does not work out. |
| Send to FCM directly | Requires signing requests with the Firebase key ourselves. |
| Local notifications | Can't be triggered by another person's phone. |
| Web Push | The browser doesn't need notifications (DEC-016). |

## Consequences

- The developer creates a free Expo account and Firebase project. The Android app must be **rebuilt** (`npx expo prebuild`, then Gradle), and this feature is tested with that build or on an emulator with Google Play services.
- The `pg_net` extension must be switched on in Supabase. It does not retry, so a notification can get lost. Members still see the voting in the app. Responses can be checked in `net._http_response` for 6 hours.
- After logging out offline, a phone can still receive a notification until the app is opened with a connection.
- Expo's optional access token isn't used. Someone would need a phone's token to send it messages, and those tokens are not readable through the app's API.
- New runtime package: `expo-notifications`. iOS is not configured.
