# Analysis — native-foundation

> Functional analysis for work item `native-foundation`, following `.adf/templates/analysis_template_v1.0.md`.
> Describes **what** the app must support and why. Unresolved matters are recorded in section 9.

---

## 1. Purpose & Scope

### Naming Conventions

This analysis follows the naming conventions of the ADF analysis template (`PascalCase` entities and capabilities, `BR-<AREA>-<NNN>` business rules, `AF-<AREA>-<NNN>` alternative flows, `NFR-<CATEGORY>-<NNN>`, `OQ-<NNN>`, `DEC-<NNN>`, `INT-<AREA>-<NNN>`, `UPPER_SNAKE_CASE` roles). Areas used: `SESSION`, `OFFLINE`, `INVITE`, `APP`.

Project domain terms (see `.adf/project-context.md`): **group**, **member**, **owner**, **invite code**, **display name**. **Night** is reserved for a future concept and not used here.

### 1.1 Purpose

Movie Night was first delivered as a Progressive Web App. The course assignment now requires an actual mobile app. This work item turns the existing functionality into a dependable native Android app: users stay logged in on their phone, everything that already exists keeps working, the app behaves sensibly without internet, it has its own identity, and an evaluator can install it.

**Change request (2026-12-01):** the web/PWA version is **not** retired. The course requires browser-based end-to-end tests (e.g. Cypress), so the same app must keep working in the browser for all non-native features (confirmed with the teacher). `CAP-008` is superseded by `CAP-009`, and browser E2E testing is added as `NFR-TEST-001`.

No new end-user features are introduced; later work items (settings screen, native feature, movie search) build on this foundation.

### 1.2 Business Objective

- Meet course requirement 1 (a working application) on Android.
- Meet course requirement 2 (login functionality, with a shared demo login) in a way that suits a phone: no repeated logins.
- Support course requirement 5 (consistent UX and UI) by keeping the existing look and interaction patterns on native.
- Let the teacher install and evaluate the app without the developer's computer being involved.

### 1.3 In Scope

- Keeping a user logged in on the phone until they explicitly log out (`CAP-001`).
- Logging out on the phone, including while offline, and removing that user's data from the phone (`CAP-002`).
- Parity: all existing capabilities work in the native app as they do today (`CAP-003`).
- Sharing a group invite through the Android share sheet without a website link (`CAP-004`).
- Offline behaviour: an offline banner, previously loaded information stays readable, changes are unavailable (`CAP-005`).
- App identity: the app presents itself as Movie Night with its own icon and app name (`CAP-006`).
- Installation for evaluation: a downloadable Android installation file (APK) with instructions and the demo login in the README (`CAP-007`).
- ~~Retiring the web version (`CAP-008`)~~ — superseded by the change request.
- Using Movie Night in the browser as a PWA with the same non-native features, staying logged in until logout (`CAP-009`).
- Browser-based end-to-end tests with Cypress against a dedicated test account (`NFR-TEST-001`).
- Visual parity, including the subtle film-grain texture on the dark background (`CAP-003`, `DEC-008`).

### 1.4 Out of Scope

- Joining a group by scanning a QR code, and showing a group's QR code (separate future work item, see `DEC-005`).
- The settings screen and the course's native-feature requirement (separate future work item).
- Profile photos, push notifications, movie search, movie nights.
- Email verification, forgot password, 2FA, OAuth login, change email/password, delete account (future user-management work; see constraint C-5).
- Making changes while offline and syncing them later (`DEC-007`).
- Links that open the app directly (deep links / Android App Links).
- iOS / iPhone support.
- Any change to existing group, membership or ownership rules.

### 1.5 Actors & Stakeholders

| Actor / Stakeholder | Description |
| --- | --- |
| Visitor | Person using the app while not logged in; can sign up or log in. |
| Member (`MEMBER`) | Logged-in user; sees and uses the groups they belong to. |
| Owner (`OWNER`) | Member who manages a group (existing rules, unchanged). |
| Evaluator (teacher) | Installs the app from the README link (or opens the web version) and logs in with the demo account to assess the course requirements; runs or reviews the browser E2E tests. |
| Developer (student) | Builds and publishes the installation file and maintains the backend. |

### 1.6 Assumptions

- A-1: The demo account referenced in the README exists and is a member of at least one group, so the evaluator has data to see.
- A-2: A dedicated E2E test account exists in the Supabase project, separate from the demo account, so automated tests never change the evaluator's demo data.

### 1.7 Constraints

- C-1: Android (native) and modern browsers (web/PWA build of the same code); phones at common widths (~360–412 dp). iOS is out of scope.
- C-2: The existing technology stack stays (Expo / React Native, Supabase Auth and database); see `.adf/project-context.md`.
- C-3: Course guidance: on Android, login tokens are kept in the phone's secure storage (Android Keystore-backed), **not** in plain app storage (AsyncStorage). Browsers have no Keystore; the web build uses the browser's own storage (`DEC-013`).
- C-4: The existing backend rules (schema scripts `001_groups.sql`, `002_group_management.sql`) are not changed by this work item.
- C-5: Future user-management features (2FA, OAuth, email verification links) are expected; nothing in this work item may assume email + password is the only sign-in method.
- C-6: Existing UI conventions apply (dark poster style, Android patterns, tap targets ≥ 48 dp, styles in `StyleSheet` at the bottom of each file).
- C-7: The web/PWA build must keep working for every non-native feature; native-only features get a simple web alternative (`DEC-012`, `DEC-016`).
- C-8: End-to-end tests use a browser-based tool such as Cypress (course requirement, confirmed with the teacher).

### 1.8 Dependencies

- Supabase project (authentication and data) must be available and not paused.
- An Expo account for building the installation file (developer's account).
- The demo account (A-1).
- Later work items (settings, QR join, movie search) depend on this work item.
- GitHub Pages hosting for the web/PWA build.
- The E2E test account (A-2).

### 1.9 Source Material

- Course requirements as provided by the developer on 2026-11-29 (working app, login + README credentials, committed ADF, ≥ 1 native feature, consistent UX/UI, settings screen).
- Course lesson 7 slides, "User management, login & user settings" (secure storage, long-lived sessions, silent token refresh, offline, settings and permissions).
- `.adf/project-context.md` (current functionality, platform-specific code inventory).
- Teacher's confirmation (via the developer, 2026-12-01) that E2E tests run in the browser with a tool like Cypress, so the web/PWA version must keep supporting non-native features.
- Existing behaviour of the app (README "Screens" section, `supabase/*.sql`).
- Developer decisions recorded in section 9 (`DEC-001` … `DEC-016`).

---

## 2. Domain Model

### 2.1 Domain Overview

No new shared (server-side) business entities are introduced. Existing entities (`Profile`, `Group`, `GroupMember`) keep their meaning and rules.

Two **device-local** concepts are introduced; they exist only on the user's phone:

```text
User (Supabase account) 1 --- 0..1 DeviceSession   (on a given phone)
User                    1 --- 0..1 CachedData      (on a given phone)
```

### 2.2 Persistent Entities (device-local)

#### 2.2.1 `DeviceSession`

##### Functional Purpose

Represents the fact that a specific user is logged in on this phone, so the app can open directly into their groups without asking for credentials again.

##### Attributes

| Attribute | Type | Required | Default | Constraints | Functional Meaning |
| --- | --- | ---: | --- | --- | --- |
| `userId` | UUID | Yes | — | Immutable for the session | Which account is logged in. |
| `credentials` | Secret | Yes | — | Kept only in secure storage (C-3); never shown | Proof of the login that lets the app act for the user and renew it silently. |

##### Relationships

| Related Entity | Relationship | Mandatory | Functional Meaning |
| --- | --- | ---: | --- |
| `User` | `0..1 : 1` per phone | Yes | At most one logged-in user per phone at a time. |

##### Lifecycle

```text
NONE → ACTIVE → (logout | rejected by server) → NONE
```

- `NONE → ACTIVE`: successful login or sign-up (with immediate login).
- `ACTIVE → NONE`: the user logs out (`CAP-002`), or the server no longer accepts the session (e.g. revoked).
- An `ACTIVE` session does not end because of time or app restarts (`DEC-003`).

##### Business Invariants

- `INV-SESSION-001` A phone holds at most one `DeviceSession` at a time.

#### 2.2.2 `CachedData`

##### Functional Purpose

Represents the information last loaded for the logged-in user (their groups, group details with members and owner, and their own profile), so it can still be read without internet.

##### Attributes

| Attribute | Type | Required | Default | Constraints | Functional Meaning |
| --- | --- | ---: | --- | --- | --- |
| `ownerUserId` | UUID | Yes | — | Equals the `DeviceSession.userId` that loaded it | Whose data this is. |
| `groups` | List | No | empty | As last received from the server | The user's group list. |
| `groupDetails` | Map of group → details | No | empty | Per group last opened | Members, owner, name and invite code of a group. |
| `profile` | Profile | No | — | — | The user's display name and email. |

##### Relationships

| Related Entity | Relationship | Mandatory | Functional Meaning |
| --- | --- | ---: | --- |
| `DeviceSession` | `0..1 : 1` | Yes | Cached data only exists while that user is logged in on the phone. |

##### Lifecycle

```text
EMPTY → FILLED (data loaded online) → REFRESHED (loaded again online) → EMPTY (logout)
```

##### Business Invariants

- `INV-OFFLINE-001` Cached data is never shown to a different user than the one who loaded it.
- `INV-OFFLINE-002` Cached data is read-only; it never replaces or overrides information on the server.

---

## 3. Functional Capabilities

### 3.1 `CAP-001` RememberLogin

#### Objective

A user who logged in once stays logged in on their phone until they log out themselves, as users expect from mobile apps.

#### Capability Trigger

The user opens the app (cold start or returning from the background).

#### Actors

`MEMBER`.

#### Authorization

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| `MEMBER` | Yes | Has an `ACTIVE` `DeviceSession` on this phone. |
| Visitor | No | Sees the login screen. |

#### Preconditions

- The user logged in on this phone earlier and did not log out.

#### Functional Flow

1. The user opens the app.
2. The app recognises the stored session and shows the user's groups without a login screen.
3. While the app is in use, the login stays valid without the user noticing (silent renewal).

#### Alternative Flows

```text
AF-SESSION-001 — No stored session
The login screen is shown.

AF-SESSION-002 — Session no longer accepted by the server
The user is returned to the login screen; cached data of that user is removed.

AF-SESSION-003 — Opened offline with a stored session
The app opens into the user's cached information with the offline banner (CAP-005); it does not log the user out.
```

#### Business Rules

```text
BR-SESSION-001
A login on the phone remains valid until the user logs out or the server rejects it; it does not expire because of time or app restarts. (DEC-003)

BR-SESSION-002
The stored login is kept in the phone's secure storage. (C-3)
```

#### Postconditions

- The user is in the app as the same account as before.

#### Limits

- One logged-in account per phone (`INV-SESSION-001`).

### 3.2 `CAP-002` LogOut

#### Objective

The user ends their login on this phone; nothing of their account remains on the phone.

#### Capability Trigger

The user taps **Log out**.

#### Actors

`MEMBER`.

#### Authorization

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| `MEMBER` | Yes | — |

#### Preconditions

- The user is logged in.

#### Functional Flow

1. The user taps Log out.
2. The stored login and all cached data are removed from the phone.
3. The login is ended on the server (revoked).
4. The login screen is shown.

#### Alternative Flows

```text
AF-SESSION-004 — Log out while offline
Steps 2 and 4 happen immediately; the server-side login is not revoked and ends on its own. Logging out is never blocked. (DEC-010)
```

#### Business Rules

```text
BR-SESSION-003
Logging out removes the stored login and all cached data of that user from the phone. (DEC-009)

BR-SESSION-004
Logging out is always possible, also without a connection. (DEC-010)
```

#### Postconditions

- No `DeviceSession` and no `CachedData` exist on the phone.

### 3.3 `CAP-003` UseExistingFeaturesNatively

#### Objective

Everything Movie Night does today works in the Android app with the same behaviour and look.

#### Capability Trigger

Normal use of the app.

#### Actors

Visitor, `MEMBER`, `OWNER`.

#### Authorization

Unchanged from the current app (owner-only actions remain owner-only).

#### Functional Flow

The following existing behaviour must be available and behave as today:

1. Sign up (name, email, password) and log in.
2. See your groups; start a group; join a group with an invite code.
3. Open a group: members, owner crown, "you" marker.
4. Group menu: invite friends, rename (owner), new invite code (owner), make owner / remove member (owner), leave, delete (owner), with the existing confirmation dialogs and leave rules.
5. Profile: see name and email, change display name, log out.
6. Bottom tabs (Groups, Profile), app bar, floating "+" button, bottom sheets, menus, dialogs and toasts as today.
7. Same visual style, including the subtle film-grain texture on the background. (`DEC-008`)

#### Business Rules

```text
BR-APP-001
Existing group, membership and ownership rules are unchanged. (C-4)
```

#### Postconditions

- Each existing capability produces the same outcome as in the current app.

### 3.4 `CAP-004` ShareGroupInvite

#### Objective

A member invites friends to a group by sharing the invite code through the apps on their phone.

#### Capability Trigger

The member chooses **Invite friends → Share invite**.

#### Actors

`MEMBER`.

#### Authorization

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| `MEMBER` | Yes | Member of the group. |

#### Functional Flow

1. The member opens Invite friends and taps Share invite.
2. The Android share sheet opens with the message: `Join "<group name>" on Movie Night with code <INVITE CODE>`.
3. The member picks an app (e.g. WhatsApp) and sends it.

#### Alternative Flows

```text
AF-INVITE-001 — Share cancelled
Nothing happens; the invite sheet stays as it was.

AF-INVITE-002 — Sharing not possible on the device
The invite code is shown to the member so they can pass it on manually.
```

#### Business Rules

```text
BR-INVITE-001
The invite message contains the group name and invite code, and no website link. (DEC-004)
```

### 3.5 `CAP-005` UseAppOffline

#### Objective

Without internet the app stays usable for reading, and is clear about what is not possible.

#### Capability Trigger

The phone loses its internet connection, or the app is opened without one.

#### Actors

`MEMBER`.

#### Functional Flow

1. While there is no connection, a banner at the top of the screen says the user is offline.
2. Screens show the information last loaded for this user (group list, group details, profile).
3. Actions that change data are unavailable and say they need a connection.
4. When the connection returns, the banner disappears and the shown information is refreshed.

#### Alternative Flows

```text
AF-OFFLINE-001 — Nothing cached yet
A screen opened offline that has never been loaded shows that it can't be loaded while offline, with a way to retry.

AF-OFFLINE-002 — Connection lost during an action
The action fails without partial changes and the user is told it needs a connection.
```

#### Business Rules

```text
BR-OFFLINE-001
An offline banner is shown whenever the phone has no connection. (DEC-006)

BR-OFFLINE-002
All read-only screens show the last loaded information of the logged-in user while offline. (DEC-006)

BR-OFFLINE-003
Actions that change data (create, join, leave, rename, new invite code, make owner, remove member, delete, change display name, sign up, log in) are unavailable while offline; nothing is queued for later. (DEC-007)

BR-OFFLINE-004
Log out remains available offline. (BR-SESSION-004)
```

#### Postconditions

- No change is ever made offline; server data stays the single source of truth (`INV-OFFLINE-002`).

### 3.6 `CAP-006` PresentAppIdentity

#### Objective

On the phone the app is recognisably "Movie Night", not the course starter template.

#### Capability Trigger

Installing and launching the app.

#### Functional Flow

1. The app appears on the home screen and in Android settings as **Movie Night** with the Movie Night icon.
2. The app opens on the dark Movie Night theme.

#### Business Rules

```text
BR-APP-002
The app name shown on the phone is "Movie Night" and uses the existing Movie Night icon. 
```

### 3.7 `CAP-007` InstallForEvaluation

#### Objective

The evaluator can install and test the app on any Android phone without the developer's computer.

#### Capability Trigger

The evaluator follows the README.

#### Actors

Evaluator, Developer.

#### Functional Flow

1. The developer publishes an Android installation file (APK). (`DEC-002`)
2. The README contains the download link, installation steps and the demo login.
3. The evaluator installs the app and logs in with the demo account.

#### Business Rules

```text
BR-APP-003
The README states how to install the app and the demo login credentials. (course requirement 2)
```

### 3.8 `CAP-008` RetireWebVersion — SUPERSEDED

> Superseded on 2026-12-01 by `CAP-009` (change request: browser E2E tests require the web/PWA version). Kept for traceability; not to be implemented.

#### Objective

Stop delivering Movie Night as a website so only the Android app is maintained.

#### Functional Flow

1. The website is no longer published; the old address no longer serves the app. (`DEC-011`)
2. Web-only parts of the project (website deployment, offline website support, website manifest and page template) are removed.

#### Business Rules

```text
BR-APP-004 — SUPERSEDED by BR-WEB-001
After this work item, Movie Night is delivered only as an Android app. (DEC-001)
```

### 3.9 `CAP-009` UseAppInBrowser

#### Objective

Movie Night keeps working in the browser (installable PWA on GitHub Pages) for all non-native features, so it can be used and tested end-to-end in a browser.

#### Capability Trigger

A user opens the web address, or the installed PWA.

#### Actors

Visitor, `MEMBER`, `OWNER`, Evaluator.

#### Authorization

As in the Android app.

#### Functional Flow

1. The user opens `https://seppedb.github.io/movie-night/` (or the installed PWA).
2. They sign up or log in; the login is kept in the browser until they log out (`DEC-013`).
3. Every non-native capability works as in the Android app: groups, group management, profile, invites, offline banner and cached reading, logout.
4. The web version can still be installed as a PWA.

#### Alternative Flows

```text
AF-WEB-001 — Browser cannot share
When the browser has no share function, the invite code is shown so the user can pass it on manually (same as AF-INVITE-002).

AF-WEB-002 — Native-only feature
Where a feature needs the phone (e.g. scanning a QR code in a later work item), the web version offers a simple alternative instead (e.g. typing the invite code). (DEC-016)
```

#### Business Rules

```text
BR-WEB-001
Movie Night is delivered as a native Android app and as a web/PWA build of the same code; every non-native feature is available in both. (DEC-012)

BR-WEB-002
On the web, a login is kept in the browser until the user logs out, and logging out removes it and all cached data from the browser. (DEC-013, BR-SESSION-003)

BR-WEB-003
A native-only feature has a simple web alternative. (DEC-016)
```

#### Postconditions

- The same account and data are available on Android and in the browser.

---

## 4. Validation & Error Behaviour

### 4.1 Validation Principles

- Existing validation (names, invite codes, credentials) is unchanged.
- A failed action never leaves a partial change.
- "Needs a connection" is distinguishable from other errors.

### 4.2 Error Categories

| Error Category | Meaning |
| --- | --- |
| OFFLINE | The action needs a connection and the phone has none. |
| SESSION_ENDED | The server no longer accepts the login; the user must log in again. |
| VALIDATION_ERROR / BUSINESS_RULE_VIOLATION / AUTHORIZATION_ERROR | As today. |
| TECHNICAL_FAILURE | The server could not complete the request. |

### 4.3 Partial Failure Behaviour

All actions remain all-or-nothing, as today. No offline queue exists.

---

## 5. Security & Data Protection

### 5.1 Authentication Requirements

Login remains required for everything except the login/sign-up screen. Sign-in method today is email + password; the design must allow additional methods later (C-5).

### 5.2 Authorization Model

Unchanged: `MEMBER` sees only their own groups; `OWNER`-only actions as today.

### 5.3 Sensitive Data

| Data | Why sensitive | Restriction |
| --- | --- | --- |
| Login credentials/tokens | Grant access to the account | Only in secure storage (C-3); removed at logout. |
| Cached group and member data | Other people's names and group membership | Only shown to the user who loaded it; removed at logout (`BR-SESSION-003`). |

### 5.4 Audit Requirements

None beyond today.

### 5.5 Data Retention & Deletion

Device data is deleted at logout. Server-side retention is unchanged.

---

## 6. Integrations & External Dependencies

### 6.1 `INT-APP-001` Supabase (authentication and data)

#### Purpose

Login, session renewal, and all group/profile data, as today.

#### Direction

Bidirectional.

#### Failure Behaviour

No connection → offline behaviour (`CAP-005`); session rejected → `AF-SESSION-002`.

### 6.2 `INT-INVITE-001` Android share sheet

#### Purpose

Send the invite message through apps installed on the phone.

#### Direction

Outbound.

#### Failure Behaviour

`AF-INVITE-002`.

### 6.3 `INT-APP-002` Installation file publishing

#### Purpose

Make the APK downloadable for the evaluator (`CAP-007`).

#### Direction

Outbound (developer → evaluator).

---

## 7. Business Events

| Event | Triggering Business Fact | Relevant Information | Potential Consumers |
| --- | --- | --- | --- |
| `UserLoggedIn` | A user logged in on a phone | user | App (start session, load data) |
| `UserLoggedOut` | A user logged out on a phone | user | App (clear session and cache) |
| `SessionRejected` | The server no longer accepts a phone's login | user | App (return to login) |
| `ConnectionLost` / `ConnectionRestored` | The phone went offline / back online | — | App (banner, refresh) |

---

## 8. Non-Functional Requirements

### 8.4 Security

```text
NFR-SEC-001
Login tokens are stored only in the phone's secure (Keystore-backed) storage. (C-3)

NFR-SEC-002
No secret server key is included in the app; only the public (publishable) Supabase key.

NFR-SEC-003
In the web build, the login is stored in the browser's own storage (there is no Keystore in a browser); it is removed at logout. (DEC-013)
```

### 8.8 Testability

```text
NFR-TEST-001
The core flows of the existing features (log in and out, start and join a group, group management, profile name) are covered by end-to-end tests that run in a browser with Cypress against the real Supabase project, using a dedicated test account (A-2). Tests clean up the data they create. (C-8, DEC-014)

NFR-TEST-002
The end-to-end tests are run locally by the developer with one command; they are not part of CI. (DEC-015)
```

### 8.9 Additional Quality Requirements

```text
NFR-COMP-001
The app runs on Android phones and in the browser (web/PWA), and its screens work at widths of 360, 384 and 412 dp without horizontal scrolling or cut-off text.

NFR-USAB-001
All tappable elements have a touch area of at least 48 × 48 dp. (C-6)

NFR-USAB-002
The visual style matches the current Movie Night design (colours, fonts, components, film-grain texture). (course requirement 5, DEC-008)
```

### 8.10 Accessibility

```text
NFR-ACC-003
In the final version, every screen can be used with a screen reader: all controls have a clear label, errors and messages are read out, and the order follows the screen. (DEC-028)

NFR-ACC-004
In the final version, text has a contrast of at least 4.5:1 (3:1 for large text). (DEC-028, DEC-030)
```

---

## 9. Open Questions & Decisions

| ID | Question / Decision | Status | Decision / Answer | Owner |
| --- | --- | --- | --- | --- |
| DEC-001 | Keep or remove the website (PWA) version? | SUPERSEDED | Was: remove it. Superseded by DEC-012 on 2026-12-01. | Developer |
| DEC-002 | How does the evaluator install the app? | RESOLVED | A downloadable APK, link in the README. | Developer |
| DEC-003 | How long does a login last on the phone? | RESOLVED | Until the user logs out. | Developer |
| DEC-004 | What does the shared invite contain without a website? | RESOLVED | Group name + invite code, no link. | Developer |
| DEC-005 | Join a group by QR code? | RESOLVED | Wanted, as the camera-based native feature instead of a profile-photo upload; handled in a separate future work item, not in `native-foundation`. | Developer |
| DEC-006 | Behaviour without internet? | RESOLVED | Banner at the top; everything that can work from cached data keeps working. | Developer |
| DEC-007 | Changes while offline? | RESOLVED | Unavailable offline; nothing is queued. | Developer |
| DEC-008 | Film-grain texture on native? | RESOLVED | Recreate it natively. | Developer |
| DEC-009 | Remove cached data at logout? | RESOLVED | Yes, wipe all cached data. | Developer |
| DEC-010 | Log out while offline? | RESOLVED | Log out on the phone anyway; never blocked. | Developer |
| DEC-011 | What happens to the old website address? | SUPERSEDED | Was: take the website offline. Superseded by DEC-012: the website stays and keeps working. | Developer |
| DEC-012 | Keep the web/PWA version after all? | RESOLVED | Yes: it must keep working for all non-native features, because E2E tests run in the browser (Cypress). Confirmed with the teacher. | Developer / Teacher |
| DEC-013 | How long does a login last on the web? | RESOLVED | Until the user logs out, stored in the browser's own storage. | Developer |
| DEC-014 | What do E2E tests run against? | RESOLVED | The real Supabase project, with a dedicated test account; tests clean up what they create. | Developer |
| DEC-015 | Where do E2E tests run? | RESOLVED | Locally, by the developer; not in CI. | Developer |
| DEC-016 | What do web users get for native-only features? | RESOLVED | A simple alternative (e.g. typing an invite code instead of scanning it). | Developer |
| DEC-028 | Does accessibility apply to the existing screens too? | RESOLVED | Yes, to everything in the final version, checked at the end across all work items (2026-12-23). Narrowed by DEC-030. | Developer |
| DEC-030 | How far does the accessibility check go? | RESOLVED | Labels for screen readers and enough contrast. The largest font size and using only the keyboard are not checked (2026-12-29). | Developer |
| DEC-031 | What still goes into the final version? | RESOLVED | The app is feature complete. Story_013, Story_014, Story_027 and Story_028 are not built. The APK is sent to the evaluator instead of linked in the README (2026-12-31). | Developer |
| OQ-001 | Does QR-code scanning satisfy the course's "Camera/photo upload" native-feature option? | DEFERRED | To confirm with the teacher before the QR work item. | Developer / Teacher |

---

## 10. Traceability

| Analysis ID | Source Requirement | Related Architecture | Related Epic / Story | Related Test |
| --- | --- | --- | --- | --- |
| CAP-001 RememberLogin | Course req. 2; lesson 7 (sessions, secure storage); DEC-003 | — | — | — |
| CAP-002 LogOut | Course req. 2; lesson 7 (logout); DEC-009, DEC-010 | — | — | — |
| CAP-003 UseExistingFeaturesNatively | Course req. 1, 5; DEC-008 | — | — | — |
| CAP-004 ShareGroupInvite | Existing invite feature; DEC-004 | — | — | — |
| CAP-005 UseAppOffline | Lesson 7 (connectivity); DEC-006, DEC-007 | — | — | — |
| CAP-006 PresentAppIdentity | Course req. 1, 5 | — | — | — |
| CAP-007 InstallForEvaluation | Course req. 1, 2; DEC-002 | — | — | — |
| CAP-008 RetireWebVersion (superseded) | DEC-001, DEC-011 | — | — | — |
| CAP-009 UseAppInBrowser | Course E2E requirement (teacher); DEC-012, DEC-013, DEC-016; C-7 | — | — | — |
| NFR-ACC-003, NFR-ACC-004 | Course accessibility guidance; DEC-028 | — | — | — |
| NFR-TEST-001, NFR-TEST-002 | Course E2E requirement (teacher); C-8; DEC-014, DEC-015 | — | — | — |
| NFR-SEC-003 | DEC-013 | — | — | — |
| NFR-SEC-001 | Lesson 7 (secure storage); C-3 | — | — | — |
| NFR-COMP-001, NFR-USAB-001, NFR-USAB-002 | Course req. 5; C-1, C-6 | — | — | — |
