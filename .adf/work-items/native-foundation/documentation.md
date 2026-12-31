# Documentation — native-foundation

The base of Movie Night: the Android app and the web app, logging in, groups, inviting friends and using the app offline. Written from `development-summary.md` and `test-results.md` on 2026-12-31. This is not a release approval.

## What users can do

| Part | What it does | Story |
| --- | --- | --- |
| Android app and web app | The same app on the phone and in the browser. The web app can be installed from the browser | Story_001, Story_003, Story_004, Story_011 |
| Staying logged in | Closing the app or the browser doesn't log you out | Story_002, Story_011 |
| Group page | Buttons above the films. The number of members opens the member list, where the owner manages members | REF-002 |
| Sharing an invite | Opens the share screen of the phone or browser. A browser without one shows the code | Story_005 |
| Offline | A banner on every screen. What was loaded before stays readable; changing something says that it needs a connection | Story_006, Story_007 |
| Logging out | Also works offline, and removes the saved data from the device | Story_008 |
| Screen reader | Every control has a name, and text has enough contrast | Story_029 |

## Good to know

- **Where the login is stored:** in secure storage on the phone, in `localStorage` in the browser.
- **Checking the login:** the app opens right away with the stored login and checks it with the server in the background. A login that was ended elsewhere can show the app for a moment.
- **Slow connection:** saved data appears after 2 seconds without an answer. A request is given up after 15 seconds.
- **Website:** every push to `main` publishes it through `.github/workflows/deploy.yml`.
- **Browser tests:** `npm run e2e` uses the real Supabase project, with two test accounts from `cypress.env.json` (not in the repository). Test groups start with `E2E ` and are cleaned up.
- **Setting up the project and the database:** see the README.

## Known limits

- The display name is changed in two steps. If the second one fails, other members see the new name and you still see the old one, until you save it again (R-80).
- A Wi-Fi network or VPN that Android wrongly calls offline makes the app act as if it is offline (R-82).
- In rare cases, a late check of an old login logs out a new one. Logging in again solves it (D-19).
- After logging out offline, the login stays valid on the server until it expires.
- On a slow connection, logging out can take 15 seconds or more.
- Email addresses aren't confirmed, and there is no "forgot password", 2FA or deleting an account.
- Only Android and the browser are supported, not iPhone.

## Still to check

- On a phone: the device test run at the top of `TODO.md`, which includes TalkBack (M-112). Until then it isn't known whether TalkBack reads new errors by itself (R-87).
- `npm run e2e` with the new group page (M-115).

Not planned: Story_013 and Story_014 (DEC-031).
