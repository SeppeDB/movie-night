# Stories — native-foundation

- **Inputs:** `.adf/project-context.md`, `analysis.md` (this folder), `.adf/architecture/architecture.md`, ADR001–ADR008
- **Delivery context:** MVP, unless a story says Nice-to-have
- **Updated:** 2026-12-23. The web version stays (CAP-009, ADR008): Story_009 is superseded, Story_011–014 and Story_029 are new, Story_005–008 and Story_010 are adjusted. Story_001–004 are done and unchanged.
- **Execution order:** see `story-execution-tracker.md`; the order together with `movie-nights` is in `../movie-nights/stories.md`
- **Layer tags** (from `architecture.md` §4.1): `Front-End` (screens, components), `State` (Zustand stores), `Service` (src/services), `Device` (SecureStore, AsyncStorage, NetInfo, Share), `Security`, `Build & Delivery` (app.json, EAS, CI, README)
- **Definition of done (all stories):** acceptance criteria met; tests per ADR006 added and passing (`npm test`, `npx tsc --noEmit`); every function/component with logic has JSDoc with its `Story_###` (architecture §7); verified on an Android phone where the story says so. From Story_005 on, non-native behaviour is also checked in the browser (BR-WEB-001).

---

## Epic E1 — Movie Night on the phone

- **Purpose:** the existing app runs as a native Android app that looks and behaves like Movie Night.
- **Scope:** running the current features natively, the app's own identity on the phone, the visual style including the film grain.
- **Source requirements:** CAP-003, CAP-006, NFR-COMP-001, NFR-USAB-001, NFR-USAB-002, DEC-008; ADR001, ADR004, ADR005, ADR006.

### Story_001 — Use the existing features in the Android app

- **Epic:** E1 · **Delivery context:** MVP
- **Layer tags:** Front-End, Service, Build & Delivery
- **Dependencies:** None

**Description**
As a member
I want to use everything Movie Night already offers in the Android app
So that I can pick films with my groups from my phone instead of a website.

**Deliverables**
- The app starts and runs on an Android phone (Expo Go during development).
- Sign up, log in, the Groups and Profile tabs, starting/joining a group, the group page with its ⋮ menu, sheets, dialogs and toasts all work natively with today's behaviour.
- The Supabase client is configured for native use instead of the browser (session persistence itself is Story_002).
- No browser-only API is executed in the app at runtime (the invite share is reworked in Story_005).
- The automated test setup from ADR006 is in place (`npm test` runs Jest with `jest-expo` and React Native Testing Library).

**Business rules**
- BR-APP-001 Existing group, membership and ownership rules are unchanged.

**Acceptance criteria**
1. Given the app is opened on an Android phone, when it starts, then the login screen is shown without errors.
2. Given valid credentials, when the user logs in, then the Groups tab shows their groups.
3. Given a logged-in member, when they start a group, join with a code, open a group and use the ⋮ menu actions (invite sheet opens, rename, new code, make owner, remove, leave, delete as allowed), then each behaves as in the current app.
4. Given the Profile tab, when the member changes their display name, then it is saved and shown.
5. At widths 360, 384 and 412 dp, no screen scrolls horizontally or cuts off text, and all tappable elements are at least 48 × 48 dp.
6. `npm test` runs and passes, and `npx tsc --noEmit` passes.

**Test scenarios**
- Happy: log in, list groups, create group, join group, open group, rename, leave (device check).
- Negative: wrong password shows the existing error; invalid invite code shows "No group found…".
- Authorization: a non-owner sees only Invite and Leave in the ⋮ menu.
- Automated: a smoke component test renders the login screen.

**Regression suite:** Yes (core flows).
**Requirement traceability:** CAP-003, BR-APP-001, NFR-COMP-001, NFR-USAB-001, C-2; ADR001, ADR006.
**Demo scope:** the full current app running on the S24.
**Business value:** Movie Night becomes an actual mobile app (course requirement 1).
**Out of scope:** staying logged in after restart (Story_002), offline behaviour (Story_006/007), sharing (Story_005), app name/icon (Story_003).

### Story_003 — Recognise Movie Night on the phone

- **Epic:** E1 · **Delivery context:** MVP
- **Layer tags:** Build & Delivery, Front-End
- **Dependencies:** Story_001

**Description**
As a member
I want the app to appear as Movie Night with its own icon and opening screen
So that I can find it on my phone and it feels like a real app, not a template.

**Deliverables**
- App identity per ADR004: name "Movie Night", package `be.ucll.movienight`, scheme `movienight`, slug `movie-night`.
- Launcher icon and Android adaptive icon (dark background, "M." mark within the safe zone).
- Splash screen: Movie Night mark on the dark background.
- Icons live in `assets/`.

**Business rules**
- BR-APP-002 The app name shown on the phone is "Movie Night" and uses the existing Movie Night icon.

**Acceptance criteria**
1. Given the app is installed, when the user looks at the home screen or app drawer, then it is listed as "Movie Night" with the Movie Night icon.
2. Given launchers with circle or squircle icon masks, when the icon is shown, then the "M." mark is fully visible.
3. Given the app starts, when it is loading, then a dark Movie Night splash screen is shown instead of a white screen.
4. Given Android Settings → Apps, when the user opens the app's entry, then it is called "Movie Night".

**Test scenarios**
- Device: install a build, check launcher name/icon, round-mask launcher, splash on cold start, Settings → Apps entry.
- Automated: a config check that `app.json` contains the agreed name, package, scheme and slug.

**Regression suite:** No.
**Requirement traceability:** CAP-006, BR-APP-002, NFR-USAB-002; ADR004.
**Demo scope:** the Movie Night icon on the home screen and the dark splash.
**Business value:** a recognisable app (course requirement 5, consistent UI).

### Story_004 — See the familiar film-grain look

- **Epic:** E1 · **Delivery context:** MVP
- **Layer tags:** Front-End
- **Dependencies:** Story_001

**Description**
As a member
I want the app to keep Movie Night's subtle film-grain texture
So that the app looks the same as the Movie Night I know.

**Deliverables**
- A seamless noise texture asset and a full-screen, non-interactive grain overlay rendered once in the root layout (ADR005).

**Acceptance criteria**
1. Given any screen, when it is shown, then a subtle grain texture is visible over the dark background, comparable to the website version.
2. Given the grain overlay, when the user taps buttons, list rows, inputs or the tab bar, then every tap reaches the element underneath.
3. Given text on any screen, when the grain is shown, then text remains as readable as without it.

**Test scenarios**
- Device: visual comparison with a screenshot of the website; tap every interactive element type on one screen.
- Automated: component test that the overlay renders and does not take touches (`pointerEvents="none"`).

**Regression suite:** No.
**Requirement traceability:** CAP-003, NFR-USAB-002, DEC-008; ADR005.
**Demo scope:** the grain visible on the Groups screen.
**Business value:** visual consistency (course requirement 5).

---

## Epic E2 — Stay signed in

- **Purpose:** the login behaves like a mobile app: you stay signed in until you sign out, securely.
- **Scope:** keeping the login across app restarts, logging out (online and offline).
- **Source requirements:** CAP-001, CAP-002, BR-SESSION-001…004, NFR-SEC-001, C-3, C-5, DEC-003, DEC-009, DEC-010; ADR002, ADR003.

### Story_002 — Stay logged in after closing the app

- **Epic:** E2 · **Delivery context:** MVP
- **Layer tags:** Service, Device, Security, State
- **Dependencies:** Story_001

**Description**
As a member
I want to stay logged in when I close and reopen the app
So that I don't have to type my email and password every time.

**Deliverables**
- The Supabase session is stored in Android secure storage through the chunked SecureStore adapter (ADR002).
- The login is renewed silently while the app is in the foreground (auto-refresh started/stopped with the app state).
- If the stored login is rejected by the server, the user is returned to the login screen.

**Business rules**
- BR-SESSION-001 A login remains valid until the user logs out or the server rejects it; not because of time or restarts.
- BR-SESSION-002 The stored login is kept in the phone's secure storage.

**Acceptance criteria**
1. Given a user logged in, when they fully close the app and open it again, then their Groups tab is shown without the login screen.
2. Given a user who has not used the app for several days, when they open it, then they are still logged in.
3. Given the stored login, when it is saved, then it is saved only in secure (Keystore-backed) storage, also when it is larger than a single secure-storage value allows.
4. Given the server no longer accepts the stored login, when the app opens, then the login screen is shown.
5. Sign-in calls still go only through `authService` / `useAuthStore` (no screen calls Supabase Auth directly).

**Test scenarios**
- Unit: secure storage adapter writes/reads/removes values below and above the chunk size; a shorter value overwrites a longer one without leftover chunks; missing chunks return `null`.
- Unit: auto-refresh starts on `active` and stops on `background`.
- Device: log in, kill the app, reopen → still logged in; airplane-mode-free restart after a day.
- Negative: revoke the session (log out on another device / in Supabase) → app shows login.

**Regression suite:** Yes.
**Requirement traceability:** CAP-001, BR-SESSION-001, BR-SESSION-002, AF-SESSION-001, AF-SESSION-002, NFR-SEC-001, C-3, C-5, DEC-003; ADR002.
**Demo scope:** close and reopen the app and stay logged in.
**Business value:** a normal mobile login experience (course requirement 2, lesson 7).
**Out of scope:** opening offline with a stored login (Story_007 covers showing cached data); logout (Story_008); 2FA/OAuth.

### Story_008 — Log out of the app

- **Epic:** E2 · **Delivery context:** MVP
- **Layer tags:** Service, Device, Security, State, Front-End
- **Dependencies:** Story_002, Story_007, Story_011

**Description**
As a member
I want to log out on my phone, even without internet
So that nobody else can use my account or see my groups on this phone.

**Deliverables**
- Logout revokes the login on the server when online, and logs out locally when offline (ADR002).
- Logout removes the stored login and all cached data of that user from the phone (ADR003 `clearUserCache`).
- The same cleanup happens when the server rejects the login (Story_002 AC4).

**Business rules**
- BR-SESSION-003 Logging out removes the stored login and all cached data of that user from the phone.
- BR-SESSION-004 Logging out is always possible, also without a connection.

**Acceptance criteria**
1. Given a logged-in member online, when they tap Log out, then the login screen is shown and the session is revoked on the server.
2. Given a logged-in member offline, when they tap Log out, then the login screen is shown immediately.
3. Given a member logged out, when another account logs in on the same phone and goes offline, then none of the previous user's groups or names are shown.
4. Given a member logged out, when the app is reopened, then the login screen is shown.
5. Given a member logs out in the browser, when the page is opened again, then the login screen is shown and no login or cached data is left in the browser.

**Test scenarios**
- Unit: logout online calls a global sign-out; when it fails with a network error, a local sign-out follows; cache for that user is cleared in both cases.
- Unit: `clearUserCache` removes only keys of that user.
- Device: log out online; log out in airplane mode; switch accounts and go offline.

**Regression suite:** Yes.
**Requirement traceability:** CAP-002, BR-SESSION-003, BR-SESSION-004, AF-SESSION-004, INV-OFFLINE-001, BR-WEB-002, NFR-SEC-003, DEC-009, DEC-010; ADR002, ADR003, ADR008.
**Demo scope:** log out in airplane mode, log in as another account, no leftover data.
**Business value:** privacy and control over the account (lesson 7: logout deletes tokens and revokes).

---

## Epic E3 — Use the app offline

- **Purpose:** without internet the app stays readable and is honest about what can't be done.
- **Scope:** offline banner, online-only actions, reading last loaded data, refresh on reconnect.
- **Source requirements:** CAP-005, BR-OFFLINE-001…004, AF-OFFLINE-001, AF-OFFLINE-002, INV-OFFLINE-001/002, DEC-006, DEC-007; ADR003.

### Story_006 — Know when I'm offline

- **Epic:** E3 · **Delivery context:** MVP
- **Layer tags:** State, Device, Service, Front-End
- **Dependencies:** Story_001

**Description**
As a member
I want to see when my phone is offline and which actions need internet
So that I'm not confused when something can't be done.

**Deliverables**
- Connectivity state from NetInfo in a store (`isOnline`) and an offline banner at the top of every screen (ADR003).
- Actions that change data are unavailable while offline: the "+" button, sheet submit buttons, group ⋮ actions that change data, Save name, Log in and Sign up show that they need a connection; service calls that change data throw an offline error.
- The same applies to the movie night actions that exist by then (suggest, remove, start, vote, undo, end, new night; ADR009).
- Every request to the server has a time limit, so the app never keeps waiting for an answer that does not come (test defect D-12 of Story_026).

**Business rules**
- BR-OFFLINE-001 An offline banner is shown whenever the phone has no connection.
- BR-OFFLINE-003 Actions that change data (create, join, leave, rename, new invite code, make owner, remove member, delete, change display name, sign up, log in) are unavailable while offline; nothing is queued.
- BR-OFFLINE-004 Log out remains available offline.

**Acceptance criteria**
1. Given the phone goes offline, when any screen is shown, then a banner "You're offline" appears at the top.
2. Given the phone comes back online, when the connection returns, then the banner disappears.
3. Given offline, when the member tries to start/join a group, change a group, change their name, log in or sign up, then the action does not run and the app says it needs a connection.
4. Given the connection drops during an action, when it fails, then no partial change remains and the member is told it needs a connection.
5. Given offline, when the member taps Log out, then it is still available.

**Test scenarios**
- Unit: connectivity store maps NetInfo states (connected + reachable, connected + unreachable, disconnected) to `isOnline`.
- Unit: each mutating service function throws the offline error when offline and does not call Supabase.
- Component: banner shows/hides with `isOnline`; "+" and Save are disabled offline.
- Device: toggle airplane mode on each tab, the group page and the voting screen.

**Regression suite:** Yes.
**Requirement traceability:** CAP-005, BR-OFFLINE-001, BR-OFFLINE-003, BR-OFFLINE-004, AF-OFFLINE-002, DEC-006, DEC-007; ADR003, ADR009 §4.
**Demo scope:** airplane mode on → banner and disabled actions; off → banner gone.
**Business value:** clear behaviour without connection (lesson 7, connectivity).
**Out of scope:** showing data while offline (Story_007).

### Story_007 — Read my groups while offline

- **Epic:** E3 · **Delivery context:** MVP
- **Layer tags:** Service, Device, Front-End
- **Dependencies:** Story_006, Story_002, Story_016, Story_019

**Description**
As a member
I want to still see my groups, their members and my profile without internet
So that the app stays useful when my connection is bad.

**Deliverables**
- Read-through cache per user (ADR003): reading groups, group details and the profile saves a snapshot; when offline the last snapshot is shown.
- The current movie night of a group is saved and shown in the same way (ADR009).
- When nothing was loaded before, the screen says it can't be loaded offline, with Retry.
- Focused screens refresh their data when the connection returns.
- Opening the app offline with a stored login shows the cached data with the banner (AF-SESSION-003).

**Business rules**
- BR-OFFLINE-002 All read-only screens show the last loaded information of the logged-in user while offline.
- INV-OFFLINE-001 Cached data is never shown to a different user.
- INV-OFFLINE-002 Cached data is read-only.

**Acceptance criteria**
1. Given the member opened Groups and a group online, when they go offline and reopen those screens, then the same groups, members, owner crown and profile are shown.
2. Given the app is fully closed and opened offline, when the member is logged in, then the Groups tab shows the last loaded groups with the offline banner.
3. Given a group never opened before, when the member opens it offline, then a "can't load while offline" message with Retry is shown.
4. Given cached data is shown, when the connection returns, then the screen refreshes to the latest data.
5. Given two accounts used on one phone, when one is offline, then only its own cached data is ever shown.

**Test scenarios**
- Unit: cache save/read per user key; read-through returns network data and stores it; network failure returns the snapshot; no snapshot → offline error.
- Unit: keys of user A are not read for user B.
- Component: screen shows cached data offline and the "can't load" state when empty.
- Device: load online, airplane mode, kill and reopen app.

**Regression suite:** Yes.
**Requirement traceability:** CAP-005, BR-OFFLINE-002, AF-OFFLINE-001, AF-SESSION-003, INV-OFFLINE-001, INV-OFFLINE-002, DEC-006; ADR003, ADR009 §4.
**Demo scope:** airplane mode, cold start, groups still visible.
**Business value:** usable app with poor connectivity (lesson 7, offline login and caching).
**Out of scope:** changing data offline (DEC-007); clearing the cache at logout (Story_008).

---

## Epic E4 — Invite friends from the phone

- **Purpose:** invites go out through the apps on the phone.
- **Scope:** sharing the invite text via the Android share sheet.
- **Source requirements:** CAP-004, BR-INVITE-001, AF-INVITE-001, AF-INVITE-002, DEC-004; ADR007.

### Story_005 — Share a group invite through my phone's apps

- **Epic:** E4 · **Delivery context:** MVP
- **Layer tags:** Front-End, Device
- **Dependencies:** Story_001

**Description**
As a member
I want to share a group's invite through WhatsApp or any other app on my phone
So that friends can join my group quickly.

**Deliverables**
- "Share invite" opens the Android share sheet with the text-only message from one message builder (ADR007).
- Browser-only code (`window.location`, `navigator.clipboard`) is removed from the group page.

**Business rules**
- BR-INVITE-001 The invite message contains the group name and invite code, and no website link.

**Acceptance criteria**
1. Given a member in a group's invite sheet, when they tap Share invite, then the Android share sheet opens with `Join "<group name>" on Movie Night with code <INVITE CODE>`.
2. Given the share sheet, when the member cancels, then nothing changes and the invite sheet stays open.
3. Given sharing fails, when the error occurs, then the member sees the invite code in a message so they can pass it on manually.
4. Given the owner made a new invite code, when they share, then the message contains the new code.
5. Given a browser without a share function, when the member taps Share invite, then the invite code is shown (AF-WEB-001).

**Test scenarios**
- Unit: message builder output for normal names, names with quotes, and a new code.
- Component: Share invite calls the share API with the message; cancel leaves the sheet open; error shows the code toast.
- Device: share to WhatsApp/Messages on the S24.
- Browser: share in a browser with and without a share function.

**Regression suite:** Yes.
**Requirement traceability:** CAP-004, BR-INVITE-001, AF-INVITE-001, AF-INVITE-002, AF-WEB-001, DEC-004; ADR007, ADR008.
**Demo scope:** share an invite to WhatsApp.
**Business value:** groups can grow from the phone.
**Out of scope:** QR codes and links that open the app (DEC-005, separate work item).

---

## Epic E5 — Deliver the app for evaluation

- **Purpose:** the teacher can install and test the app.
- **Scope:** building and publishing the APK, README instructions.
- **Source requirements:** CAP-007, BR-APP-003, DEC-002; ADR004.

### Story_009 — Retire the website version — SUPERSEDED

> Superseded on 2026-12-23, not to be implemented. The web version stays because the end-to-end tests run in the browser (CAP-009, DEC-012, ADR008). Replaced by Story_011–014. The id is not reused.

### Story_010 — Install the app from the README

- **Epic:** E5 · **Delivery context:** MVP
- **Layer tags:** Build & Delivery
- **Dependencies:** Story_002, Story_003, Story_011, Story_029; runs last, after everything else that goes into the final version

**Description**
As the evaluator (teacher)
I want to download and install Movie Night from a link in the README and log in with a demo account
So that I can test the app on my own Android phone.

**Deliverables**
- EAS `preview` build profile producing an APK; Supabase public values configured as EAS environment variables (ADR004).
- An APK with the final version, for both phones and emulators, published as a GitHub Release.
- README: what the app is, APK link, install steps (including allowing installs from unknown sources), web link, demo login, and how to run the tests. It describes the app first and the web version second.

**Business rules**
- BR-APP-003 The README states how to install the app and the demo login credentials.

**Acceptance criteria**
1. Given the README, when the evaluator follows the download link, then an APK of the latest version downloads without needing an Expo login.
2. Given the APK on an Android phone, when it is installed following the README steps, then Movie Night opens.
3. Given the demo login from the README, when the evaluator logs in, then they see at least one group.
4. Given the installed APK, when it is used, then it connects to the same Supabase project (data from the demo account is visible).
5. Given the README, when the evaluator follows the web link, then the same version opens in the browser and the demo login works there.
6. Given the README, when it is checked against the course requirements, then the demo login, the native feature with its test steps, and the `.adf` folder can all be found.

**Test scenarios**
- Manual: download from the README link on a phone that never had the app; install; log in with the demo account.
- Manual: install the APK on an `x86_64` emulator.
- Manual: open the deployed web version, log in, and refresh a group page (R-12).
- Negative: the APK works without the developer's computer running.

**Regression suite:** No.
**Requirement traceability:** CAP-007, CAP-009, BR-APP-003, A-1, DEC-002; ADR004, ADR008; course requirements 1–4.
**Demo scope:** fresh install from the README on a second phone.
**Business value:** the course evaluator can assess the app.
**Out of scope:** writing the native feature's test steps (Story_023).
**Open questions:** None.

---

## Epic E6 — Movie Night in the browser

- **Purpose:** the web version keeps working, so the app can be used and tested in a browser.
- **Scope:** web login, one film grain, automated browser tests of the existing features, automatic checks on GitHub.
- **Source requirements:** CAP-009, BR-WEB-001…003, NFR-SEC-003, NFR-TEST-001, NFR-TEST-002, DEC-012…015; ADR006, ADR008.

### Story_011 — Log in and stay logged in in the browser

- **Epic:** E6 · **Delivery context:** MVP
- **Layer tags:** Service, Security, Front-End
- **Dependencies:** Story_002, Story_004

**Description**
As a member
I want to log in to Movie Night in my browser and stay logged in
So that I can use my groups without the Android app.

**Deliverables**
- On the web, the login is kept in the browser's own storage through the web variant of the session storage (ADR008 §3).
- The web version shows the film grain once (ADR008 §4).

**Business rules**
- BR-WEB-001 Every non-native feature is available on Android and in the browser.
- BR-WEB-002 On the web, a login is kept until the user logs out.

**Acceptance criteria**
1. Given a visitor in the browser, when they log in with valid credentials, then the Groups tab is shown.
2. Given a logged-in member, when they refresh the page or reopen the browser, then they are still logged in.
3. Given a logged-in member online, when they log out, then the login is removed from the browser and the login screen is shown.
4. Given the web version, when any screen is shown, then the grain is as subtle as on Android and every tap or click works.
5. The web export (`npx expo export --platform web`) succeeds, and login on Android still works as before.

**Test scenarios**
- Unit: the web session storage saves, reads and removes a login, and does nothing when there is no browser window.
- Browser: log in, refresh, open a group, log out, refresh.
- Negative: a wrong password shows the existing error.

**Regression suite:** Yes.
**Requirement traceability:** CAP-009, BR-WEB-001, BR-WEB-002, NFR-SEC-003, DEC-013; ADR008 §3–4.
**Demo scope:** log in in the browser, refresh, still logged in.
**Business value:** the web version works again, which every browser test depends on.
**Out of scope:** clearing cached data and logging out offline (Story_008).

### Story_012 — Test the main flows in a browser with one command

- **Epic:** E6 · **Delivery context:** MVP
- **Layer tags:** Build & Delivery, Front-End
- **Dependencies:** Story_011

**Description**
As the developer
I want one command that tries out the main flows in a real browser
So that I notice when a change breaks the app.

**Deliverables**
- `npm run e2e` starts the web app, runs the Cypress tests against the real Supabase project and stops again (ADR008 §6).
- Tests for logging in and out, starting and joining a group, and changing the profile name. The outdated `login.cy.ts` is replaced.
- Login details come from the git-ignored `cypress.env.json`; an example file shows what to fill in.

**Acceptance criteria**
1. Given the E2E accounts are filled in, when the developer runs `npm run e2e`, then all tests run and pass without further steps.
2. Given a test creates a group, when the run ends, then no `E2E ` group is left; leftovers of an aborted run are removed at the next start.
3. Given the profile test, when it ends, then the original name is restored.
4. Given the repository, when it is searched, then it contains no passwords of the E2E accounts.
5. The tests cover both tabs (Groups and Profile).

**Test scenarios**
- Happy: log in, start a group, join a group with a code, change the name, log out.
- Negative: wrong password; empty and unknown invite code.
- Negative: break something on purpose and check that the run fails.

**Regression suite:** Yes, this is the browser regression suite.
**Requirement traceability:** NFR-TEST-001, NFR-TEST-002, A-2, C-8, DEC-014, DEC-015; ADR008 §6; course E2E requirement.
**Demo scope:** one command, with Cypress clicking through the app.
**Business value:** meets the course's E2E requirement and protects the existing features.
**Needed from the developer:** two E2E accounts in Supabase and their details in `cypress.env.json`.
**Out of scope:** group management (Story_013); movie nights (tested in their own stories).

### Story_013 — Test group management in the browser

- **Epic:** E6 · **Delivery context:** Nice-to-have
- **Layer tags:** Build & Delivery
- **Dependencies:** Story_012

**Description**
As the developer
I want the browser tests to cover what owners and members can do in a group
So that mistakes in ownership rules are noticed.

**Deliverables**
- Cypress tests for renaming, a new invite code, transferring ownership, removing a member, leaving and deleting, using both E2E accounts.

**Business rules**
- BR-APP-001 Existing group, membership and ownership rules are unchanged.

**Acceptance criteria**
1. Given the owner account, when each owner action is tested, then its result is visible in the group.
2. Given the member account, when it opens the group menu, then only the actions for members are offered.
3. Given the run ends, then no `E2E ` group is left.

**Test scenarios**
- Happy: every action once.
- Authorization: a member sees no owner actions; the old invite code no longer works after making a new one.

**Regression suite:** Yes.
**Requirement traceability:** NFR-TEST-001, BR-APP-001, C-8; ADR008 §6.
**Demo scope:** the group management tests running in Cypress.
**Business value:** protects the most rule-heavy part of the existing app.

### Story_014 — Get a warning when a pushed change breaks something

- **Epic:** E6 · **Delivery context:** Nice-to-have
- **Layer tags:** Build & Delivery
- **Dependencies:** None

**Description**
As the developer
I want GitHub to check my code on every push
So that a broken version doesn't go unnoticed.

**Deliverables**
- A GitHub workflow that runs the type check and the Jest tests on pushes and pull requests, next to the existing web deployment (ADR006, ADR008 §7).

**Acceptance criteria**
1. Given a push with a failing test or type error, when the workflow runs, then GitHub shows it as failed.
2. Given a correct push, when the workflow runs, then GitHub shows it as passed.
3. Given a push to `main`, when it is processed, then the web version is still deployed as before.

**Test scenarios**
- Push a failing test on a branch, then fix it.

**Regression suite:** No.
**Requirement traceability:** ADR006, ADR008 §7; DEC-015 (E2E stays out of CI).
**Demo scope:** a green check on GitHub.
**Business value:** quality control without having to remember it.

---

## Epic E10 — Usable for everyone

- **Purpose:** people who use a screen reader or large text can use the whole app.
- **Scope:** all screens in the final version, from every work item.
- **Source requirements:** NFR-ACC-003, NFR-ACC-004, DEC-028; course accessibility guidance.

### Story_029 — Use the app with a screen reader and large text

- **Epic:** E10 · **Delivery context:** MVP
- **Layer tags:** Front-End
- **Dependencies:** Every story that adds or changes a screen, including the settings work item. Runs just before Story_010.

**Description**
As a member who uses a screen reader or large text
I want every screen to be readable and usable
So that I can pick a film with my group like everyone else.

**Deliverables**
- Every screen, sheet, dialog and menu in the app checked with TalkBack and with large text, and the problems found fixed.
- A list of the checked screens and their results in the test results.
- In the browser, a button keeps the keyboard focus while it is busy (R-50, found in Story_018).

**Acceptance criteria**
1. Given TalkBack is on, when a member goes through any screen, then every control is read out with a clear label and its role, in a logical order.
2. Given TalkBack is on, when a member logs in, starts a group, suggests a film, votes and changes a setting, then each can be completed without looking at the screen.
3. Given an error under an input field or a toast appears, then it is read out.
4. Given a sheet, dialog or menu is open, then the screen behind it can't be reached with the screen reader.
5. Given a control that is selected, switched on or unavailable, then that state is read out.
6. Given Android's largest font size at a width of 360 dp, when any screen is opened, then all text can be read and every button can be reached, by scrolling if needed.
7. Given any text, then its contrast is at least 4.5:1, or 3:1 for large text, and nothing is shown by colour alone.
8. Given the web version, when only the keyboard is used, then all controls can be reached and used, and it is visible which one is selected.

**Test scenarios**
- Device: walk through every screen with TalkBack on the S24, and again with the largest font size.
- Component: errors are announced; states such as selected and disabled are passed on.
- Browser: go through the app with only the Tab, Enter and Escape keys.
- Calculated: contrast of every text and background combination in `theme.ts`.

**Regression suite:** Yes (component tests); the device checks are done by hand.
**Requirement traceability:** NFR-ACC-003, NFR-ACC-004, NFR-ACC-001, NFR-ACC-002, DEC-028; course accessibility guidance; course requirement 5.
**Demo scope:** vote on a film with TalkBack on.
**Business value:** nobody in the group is left out.
**Out of scope:** a separate high-contrast theme.
