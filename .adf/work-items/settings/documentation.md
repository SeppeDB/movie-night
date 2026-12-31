# Documentation — settings

The Settings tab, which was called Profile before. Written from `development-summary.md` and `test-results.md` on 2026-12-31. This is not a release approval.

## What users can do

| Part | What it does | Story |
| --- | --- | --- |
| Display name | Change the name that other members see | Story_030 |
| Notifications | Turn them on or off for this phone (Android app only) | Story_030 |
| Log out | Also stops the notifications on this phone | Story_025, Story_030 |

## Good to know

- The choice for notifications belongs to the phone, not to the account. So "off" also holds for the next account on that phone.
- If Android blocks notifications, tapping the switch opens Android's question or its settings.
- Logging out doesn't wait until the phone is off the list for notifications. If that fails, for example offline, the app tries again later.
- The database needs `supabase/011_remove_push_device.sql`.

## Known limits

- When only the category "Voting" is turned off in Android's settings, the switch still says "on" (R-72).
- After logging out offline, a notification can still arrive until the app has been opened with a connection. It only contains the name of the group and "Voting has started."

## Still to check

Only the names for screen readers on a phone (M-112), in the device test run at the top of `TODO.md`.
