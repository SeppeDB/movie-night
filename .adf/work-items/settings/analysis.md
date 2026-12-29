# Analysis — settings

> Functional analysis for work item `settings`. Kept short on purpose: the developer decided on 2026-12-29 to keep the settings basic.
> Numbers (`CAP`, `DEC`, `OQ`) continue from `movie-nights`.

## 1. Purpose and scope

The course asks for a settings screen to change settings and profile (requirement 6). Today there is a Profile tab where you can change your name and log out. What is missing is a real setting.

**In scope**
- One screen with your profile and the settings of the app (`CAP-017`).
- A switch for notifications, in the Android app (`CAP-018`).
- Logging out also stops notifications: this is the existing Story_025, built together because both take the phone off the list.

**Out of scope** (`DEC-029`)
- Language, light or dark colours, changing the password, deleting the account.
- A "Reset settings" button: with one switch there is nothing to reset.
- Choosing notifications per group.

## 2. Capabilities

### CAP-017 — Settings screen

- BR-SETTINGS-001 Profile and settings are on one screen, reachable in one tap from the groups.
- BR-SETTINGS-002 Changing the name works as it does now.

### CAP-018 — Notifications on or off

- BR-SETTINGS-003 The switch shows what really happens: it is on only when Android allows notifications **and** the user hasn't turned them off in the app.
- BR-SETTINGS-004 Off takes this phone off the list of phones that get messages. On puts it back.
- BR-SETTINGS-005 The choice belongs to the phone. It stays after closing the app and after logging out.
- BR-SETTINGS-006 When Android doesn't allow notifications, turning the switch on shows Android's own question. When Android no longer shows that question, it opens Android's settings for Movie Night instead.
- BR-SETTINGS-007 In the browser there is no switch, because the browser gets no notifications (`DEC-016`).

**Alternative flows**
- AF-SETTINGS-001 No connection while switching: the switch goes back and a message says why. The app never says "off" while messages can still arrive.
- AF-SETTINGS-002 The user changes the permission in Android's settings and returns: the switch shows the new situation.
- AF-SETTINGS-003 The user refuses Android's question: the switch stays off.

## 3. Quality

The existing requirements apply: 48 dp touch targets, labels for screen readers (`NFR-ACC-001`, `NFR-ACC-002`), a short explanation next to the switch, and tests (`NFR-TEST-003`).

## 4. Decisions

| ID | Decision | By |
| --- | --- | --- |
| DEC-029 | Settings stay basic: changing your name and a switch for notifications | Developer, 2026-12-29 |

## 5. Answered question

The developer chose the suggestion on 2026-12-29.

| ID | Question | Suggestion |
| --- | --- | --- |
| OQ-013 | Does the Profile tab become the settings screen, or is there a separate settings page? | Turn the Profile tab into a **Settings** tab. Everything is then in one place, and the teacher finds the required screen at once. A separate page would hold only one switch |

## 6. Dependencies and risks

- The phone list and its rules exist already (ADR011 §2); `remove_push_device` is described there but not built yet. It needs one new script, `011_remove_push_device.sql`.
- Risk: notifications in the background can only be checked on a real phone. One Android build covers this work item, Story_025 and M-90.
