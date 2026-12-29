# Stories — settings

Source: `analysis.md`; architecture: ADR011 §2 and §3. The "Definition of done" of `movie-nights/stories.md` applies.

One new story. It is built, reviewed and tested together with Story_025 of `movie-nights`: one database script, one Android build, one test round.

## Epic E11 — My settings

- **Purpose:** members change their profile and settings in one place.
- **Scope:** name, notifications on or off, logging out. Not: language, colours, password, deleting the account.

### Story_030 — Change my settings in one place

- **Epic:** E11 · **Delivery context:** MVP
- **Layer tags:** Front-End, Device, Service, Database
- **Dependencies:** Story_023

**Description**
As a member
I want one screen with my profile and settings
So that I decide whether this phone gets notifications.

**Deliverables**
- The Profile tab becomes a Settings tab with a gear icon (OQ-013). It shows, from top to bottom: your name and email, changing your name, notifications, log out, about.
- A switch "Notifications" with the explanation "When the voting in your group starts." (Android only).
- `remove_push_device` in the database (ADR011 §2).

**Acceptance criteria**
1. Given a logged-in member, when they tap Settings, then they see their profile and settings, and changing the name works as before.
2. Given notifications are on, when the member turns the switch off and voting starts, then this phone gets no notification, also after closing and opening the app.
3. Given the member turned them off, when they turn the switch on again and voting starts, then this phone gets a notification.
4. Given Android doesn't allow notifications, when the member turns the switch on, then Android's question appears, or Android's settings open when Android no longer asks.
5. Given the permission was changed in Android's settings, when the member returns to the app, then the switch shows the new situation.
6. Given there is no connection, when the member uses the switch, then it goes back and a message explains it.
7. Given the browser, when the member opens Settings, then there is no switch for notifications.

**Test scenarios**
- Unit: on, off, refused, blocked, no connection, returning from Android's settings, turned off and then opening the app again.
- Browser test: Settings opens, the name changes, there is no switch.
- Device: criteria 2 to 5.

**Regression suite:** Yes.
**Requirement traceability:** CAP-017, CAP-018, BR-SETTINGS-001 to 007, AF-SETTINGS-001 to 003, DEC-029; ADR011; course requirement 6.
**Demo scope:** turn notifications off, start a voting, the phone stays quiet; turn them on again.
**Business value:** the last missing course requirement, and control over what the phone shows.

## Changes to Story_025 (No notifications after logging out)

- Built together with Story_030, before Story_008. Logging out without a connection doesn't work yet, so criterion 2 is built and tested with unit tests now, and checked on the phone after Story_008.
- After logging out, the app takes the phone off the list. If that fails, it tries again at the next start while nobody is logged in.
