# Stories — native-foundation

- **Inputs:** `.adf/project-context.md`, `analysis.md` (this folder), `.adf/architecture/architecture.md`, ADR001–ADR007
- **Delivery context:** MVP (single context for this work item)
- **Execution order:** see `story-execution-tracker.md`
- **Layer tags** (from `architecture.md` §4.1): `Front-End` (screens, components), `State` (Zustand stores), `Service` (src/services), `Device` (SecureStore, AsyncStorage, NetInfo, Share), `Security`, `Build & Delivery` (app.json, EAS, CI, README)
- **Definition of done (all stories):** acceptance criteria met; tests per ADR006 added and passing (`npm test`, `npx tsc --noEmit`); every function/component with logic has JSDoc with its `Story_###` (architecture §7); verified on an Android phone where the story says so.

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
- **Dependencies:** Story_002, Story_007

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

**Test scenarios**
- Unit: logout online calls a global sign-out; when it fails with a network error, a local sign-out follows; cache for that user is cleared in both cases.
- Unit: `clearUserCache` removes only keys of that user.
- Device: log out online; log out in airplane mode; switch accounts and go offline.

**Regression suite:** Yes.
**Requirement traceability:** CAP-002, BR-SESSION-003, BR-SESSION-004, AF-SESSION-004, INV-OFFLINE-001, DEC-009, DEC-010; ADR002, ADR003.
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
- Device: toggle airplane mode on each tab.

**Regression suite:** Yes.
**Requirement traceability:** CAP-005, BR-OFFLINE-001, BR-OFFLINE-003, BR-OFFLINE-004, AF-OFFLINE-002, DEC-006, DEC-007; ADR003.
**Demo scope:** airplane mode on → banner and disabled actions; off → banner gone.
**Business value:** clear behaviour without connection (lesson 7, connectivity).
**Out of scope:** showing data while offline (Story_007).

### Story_007 — Read my groups while offline

- **Epic:** E3 · **Delivery context:** MVP
- **Layer tags:** Service, Device, Front-End
- **Dependencies:** Story_006, Story_002

**Description**
As a member
I want to still see my groups, their members and my profile without internet
So that the app stays useful when my connection is bad.

**Deliverables**
- Read-through cache per user (ADR003): reading groups, group details and the profile saves a snapshot; when offline the last snapshot is shown.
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
**Requirement traceability:** CAP-005, BR-OFFLINE-002, AF-OFFLINE-001, AF-SESSION-003, INV-OFFLINE-001, INV-OFFLINE-002, DEC-006; ADR003.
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

**Test scenarios**
- Unit: message builder output for normal names, names with quotes, and a new code.
- Component: Share invite calls the share API with the message; cancel leaves the sheet open; error shows the code toast.
- Device: share to WhatsApp/Messages on the S24.

**Regression suite:** Yes.
**Requirement traceability:** CAP-004, BR-INVITE-001, AF-INVITE-001, AF-INVITE-002, DEC-004; ADR007.
**Demo scope:** share an invite to WhatsApp.
**Business value:** groups can grow from the phone.
**Out of scope:** QR codes and links that open the app (DEC-005, separate work item).

---

## Epic E5 — Deliver the app for evaluation

- **Purpose:** the teacher can install and test the app; only the app is delivered.
- **Scope:** retiring the website, building and publishing the APK, README instructions.
- **Source requirements:** CAP-007, CAP-008, BR-APP-003, BR-APP-004, DEC-001, DEC-002, DEC-011; ADR001, ADR004, ADR006.

### Story_009 — Retire the website version

- **Epic:** E5 · **Delivery context:** MVP
- **Layer tags:** Build & Delivery
- **Dependencies:** Story_001, Story_004

**Description**
As the developer
I want Movie Night to be delivered only as an Android app
So that I maintain one product and the old website no longer serves an outdated app.

**Deliverables**
- Web delivery removed (ADR001): web settings in `app.json`, `app/+html.tsx`, `public/sw.js`, `public/manifest.json`, the Pages deploy workflow; GitHub Pages unpublished.
- The web Cypress setup is removed (ADR006) and a CI workflow runs the type check and tests on pushes and pull requests.

**Business rules**
- BR-APP-004 Movie Night is delivered only as an Android app.

**Acceptance criteria**
1. Given a push to `main`, when CI runs, then no website is built or published, and the type check and tests run.
2. Given the old website address, when it is opened, then the Movie Night app is no longer served.
3. Given the project, when it is searched, then no service worker, web manifest or HTML template for the app remains.
4. Given Storybook, when it is started, then the component stories still render.

**Test scenarios**
- CI: a failing test makes the workflow fail; a clean push passes.
- Manual: open the old URL; run Storybook.

**Regression suite:** No.
**Requirement traceability:** CAP-008, BR-APP-004, DEC-001, DEC-011; ADR001, ADR006.
**Demo scope:** green CI run without a deploy; old URL no longer serves the app.
**Business value:** one maintained product.

### Story_010 — Install the app from the README

- **Epic:** E5 · **Delivery context:** MVP
- **Layer tags:** Build & Delivery
- **Dependencies:** Story_002, Story_003, Story_005, Story_006, Story_007, Story_008, Story_009

**Description**
As the evaluator (teacher)
I want to download and install Movie Night from a link in the README and log in with a demo account
So that I can test the app on my own Android phone.

**Deliverables**
- EAS `preview` build profile producing an APK; Supabase public values configured as EAS environment variables (ADR004).
- An APK published as a GitHub Release.
- README: what the app is, download link, install steps (including allowing installs from unknown sources), demo login, and no remaining PWA instructions.

**Business rules**
- BR-APP-003 The README states how to install the app and the demo login credentials.

**Acceptance criteria**
1. Given the README, when the evaluator follows the download link, then an APK of the latest version downloads without needing an Expo login.
2. Given the APK on an Android phone, when it is installed following the README steps, then Movie Night opens.
3. Given the demo login from the README, when the evaluator logs in, then they see at least one group.
4. Given the installed APK, when it is used, then it connects to the same Supabase project (data from the demo account is visible).

**Test scenarios**
- Manual: download from the README link on a phone that never had the app; install; log in with the demo account.
- Negative: the APK installs on a phone without the developer's computer running.

**Regression suite:** No.
**Requirement traceability:** CAP-007, BR-APP-003, A-1, DEC-002; ADR004; course requirements 1 and 2.
**Demo scope:** fresh install from the README on a second phone.
**Business value:** the course evaluator can assess the app.
**Open questions:** None.
