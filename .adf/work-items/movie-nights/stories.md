# Stories — movie-nights

- **Inputs:** `.adf/project-context.md`, `analysis.md` (this folder), `.adf/architecture/architecture.md`, ADR003, ADR008–ADR012
- **Delivery contexts:** **MVP** (Story_015–025) is the full night with its notification; **Nice-to-have** (Story_026–028) completes the remaining rules
- **Numbering:** story and epic numbers continue from `native-foundation`, because code comments refer to them
- **Layer tags** (from `architecture.md` §4.1): `Front-End`, `State`, `Service`, `Device`, `Security`, `Database` (tables and SQL functions), `Integration` (TMDB, Expo, Firebase), `Build & Delivery`
- **Definition of done (all stories):**
  - acceptance criteria met, on Android and in the browser unless the story is native only (NFR-COMP-002);
  - Jest tests added and `npm test` and `npx tsc --noEmit` pass; a Cypress test covers the new flow, unless the story is native only (NFR-TEST-003);
  - new screens work at 360, 384 and 412 dp, with labels for screen readers (NFR-ACC-001, NFR-ACC-002);
  - functions and components with logic have JSDoc with their `Story_###`;
  - the development summary names any SQL the developer must run. Running it keeps existing data.

## Build order across both work items

| # | Story | Why here |
| ---: | --- | --- |
| 1 | Story_011 Web login | Needed for all browser tests |
| 2 | Story_012 Browser tests | Protects everything that follows |
| 3–10 | Story_015, 016, 026, 017–021 Suggest, remove, vote, winner, new night | The core of the app. Story_026 was moved up (developer, 2026-12-23): a wrong tap would use up one of your 3 films |
| 11 | Story_022 Swiping | The way of voting the idea is built around |
| 12–13 | Story_023, Story_024 Notification | The native feature; also the biggest technical risk (R-13) |
| 14 | Story_030 Settings, with Story_025 No notifications after logout | Course requirement 6, see `settings/stories.md`. Both take the phone off the list, so they share one script and one build |
| 15–17 | Story_006, Story_007, Story_008 Offline and logout | Covers the night screens too |
| 18 | Story_025: only its phone check after logging out offline | Needs Story_008; the rest is built at 14 |
| 19 | Story_005 Share invites | Small and independent |
| 20–23 | Story_027, 028, 013, 014 | Nice-to-have, as far as time allows |
| 24 | Story_029 Screen reader labels and contrast | Checks every screen, once they are all there |
| Last | Story_010 README and final APK | Contains everything above |

---

## Epic E7 — Suggest films

- **Purpose:** members put together the list of films to choose from.
- **Scope:** finding films, suggesting them, removing them. Not: voting.
- **Source requirements:** CAP-010, CAP-011, INT-FILM-001, DEC-017, DEC-019, DEC-027; ADR009, ADR010, ADR012.

### Story_015 — Find a film

- **Epic:** E7 · **Delivery context:** MVP
- **Layer tags:** Front-End, Service, Integration, Security
- **Dependencies:** Story_011, Story_012

**Description**
As a member
I want to search for films by title
So that I can find the one I want to suggest.

**Deliverables**
- A search screen, opened from the group page, that shows matching films with poster, title and year.
- Search through the `search-films` Edge Function, for logged-in users only (ADR010).
- TMDB named as the source, with its logo and notice, in an "About" block on the Profile tab.
- Input fields have a label for screen readers and a readable placeholder colour. This improves all existing forms too.

**Business rules**
- C-10 The TMDB token is not in the app, the web build or the repository.
- C-11 TMDB is named as the source of the film data.

**Acceptance criteria**
1. Given a member on the search screen, when they type at least 2 characters and pause, then matching films appear with poster, title and year.
2. Given a film without a poster or year, when it is shown, then a placeholder with the title is shown and nothing looks broken.
3. Given a search without results, when it finishes, then the app says no films were found.
4. Given the film database can't be reached, when the member searches, then an error with a way to try again is shown.
5. Given someone who is not logged in, when they call the search function directly, then it is refused.
6. Given the Profile tab, when it is opened, then the TMDB logo and notice are visible.
7. Given a screen reader, when an input field gets focus, then its label is read out; placeholder text has a contrast of at least 4.5:1.

**Test scenarios**
- Unit: turning TMDB's answer into the app's film list, with missing year, poster and synopsis.
- Component: results, nothing found, error with retry, searching only after a pause.
- Security: call the function without a login; search the web build and repository for the token.
- E2E: search for a well-known film and see it in the list.

**Regression suite:** Yes.
**Requirement traceability:** CAP-011 (steps 1–2), INT-FILM-001, AF-SUGGEST-001, AF-SUGGEST-004, NFR-SEC-004, NFR-ACC-001, C-10, C-11, DEC-027; ADR010.
**Demo scope:** type a title and see real films with posters.
**Business value:** real films instead of typed titles.
**Needed from the developer:** a TMDB account and token, stored as `TMDB_TOKEN` in Supabase; deploying the function.
**Out of scope:** adding a film to the night (Story_016).

### Story_016 — Suggest a film for the next night

- **Epic:** E7 · **Delivery context:** MVP
- **Layer tags:** Database, Service, Front-End, Security
- **Dependencies:** Story_015

**Description**
As a member
I want to add films to my group's night
So that we have a list to choose from together.

**Deliverables**
- Every group, new or existing, has a night open for suggestions.
- The group page shows the night's films above the members, with who suggested each one.
- Picking a film in the search adds it to the night.
- The night is refreshed when the group is opened or returned to, and on pull to refresh.

**Business rules**
- BR-NIGHT-001 Every group has a night open for suggestions without anyone starting it.
- BR-NIGHT-002 Members see the latest state when they open or refresh the group.
- BR-SUGGEST-001 A member can suggest at most 3 films per night.
- BR-SUGGEST-002 Films can only be suggested while the night is open for suggestions.
- BR-SUGGEST-003 A film can be in a night only once.

**Acceptance criteria**
1. Given a group that existed before this story, when a member opens it, then it has an empty night that invites them to suggest a film.
2. Given a member with fewer than 3 suggestions, when they pick a film, then it appears in the list and other members see it after refreshing.
3. Given a member with 3 suggestions, when they try to add another, then it is refused and they are told why.
4. Given a film that is already in the list, when someone suggests it again, then it is not added and they are told so.
5. Given someone who is not in the group, when they request or change its night directly, then they get nothing.
6. Given a group is deleted, then its night and suggestions are gone too.

**Test scenarios**
- Component: empty night, list with films, messages for the limit and duplicates.
- E2E: suggest 3 films, try a fourth, try a duplicate.
- Authorization: call the functions with an account outside the group.
- Edge: two members suggest the same film at the same moment.

**Regression suite:** Yes.
**Requirement traceability:** CAP-010, CAP-011, INV-NIGHT-001, INV-SUGGEST-001, AF-NIGHT-001, AF-SUGGEST-002, AF-SUGGEST-003, BR-NIGHT-001/002, BR-SUGGEST-001…003, DEC-017, DEC-019, OQ-006, OQ-012; ADR009, ADR012.
**Demo scope:** two members fill the list of one group.
**Business value:** the first half of the app's core idea.
**Out of scope:** removing films (Story_026).

### Story_026 — Remove a suggested film

- **Epic:** E7 · **Delivery context:** Nice-to-have
- **Layer tags:** Database, Service, Front-End
- **Dependencies:** Story_016

**Description**
As a member
I want to take back a film I suggested
So that I can fix a mistake or suggest something better.

**Deliverables**
- Members can remove their own films and the owner can remove any film, until voting starts.

**Business rules**
- BR-SUGGEST-004 Until voting starts, members can remove their own suggestions and the owner can remove any suggestion.

**Acceptance criteria**
1. Given a member's own film, when they remove it, then it disappears and they can suggest another one.
2. Given another member's film, when a regular member looks at it, then no remove option is offered, and a direct request is refused.
3. Given the owner, when they remove any film, then it disappears for everyone.
4. Given voting has started, when anyone tries to remove a film, then it is refused.

**Test scenarios**
- Component: the option is shown only to the right people.
- E2E: a member removes their own film; the owner removes the member's film.
- Authorization: a direct request by a member for someone else's film.

**Regression suite:** Yes.
**Requirement traceability:** CAP-011, BR-SUGGEST-004, INV-SUGGEST-002, OQ-007; ADR009.
**Demo scope:** remove a film and add another.
**Business value:** mistakes don't use up one of your 3 films.

---

## Epic E8 — Vote and pick a winner

- **Purpose:** the group chooses one film together.
- **Scope:** starting the voting, voting, the result, the next night. Not: notifications.
- **Source requirements:** CAP-010, CAP-012, CAP-014, CAP-015, CAP-016, DEC-018, DEC-020, DEC-022, DEC-024, DEC-026; ADR009, ADR012.

### Story_017 — Start the voting

- **Epic:** E8 · **Delivery context:** MVP
- **Layer tags:** Database, Service, Front-End, Security
- **Dependencies:** Story_016

**Description**
As the owner of a group
I want to close the list of films and start the voting
So that we can choose.

**Deliverables**
- A "Start voting" button for the owner, with a confirmation.
- The group page shows every member that voting has started.

**Business rules**
- BR-START-001 Only the group owner can start the voting.
- BR-START-002 A night needs at least 2 films before voting can start.
- INV-SUGGEST-002 The suggestions of a night do not change once voting has started.

**Acceptance criteria**
1. Given a night with at least 2 films, when the owner starts and confirms, then the night changes to voting and other members see this after refreshing.
2. Given fewer than 2 films, when the owner looks at the night, then voting can't be started and it says how many films are needed.
3. Given a regular member, when they open the group, then no start button is shown, and a direct request is refused.
4. Given voting has started, when a member tries to add a film, then it is refused and the page shows the voting.
5. Given the owner taps twice, or uses an outdated screen, then voting starts only once.

**Test scenarios**
- Component: button for owner and member, with 0, 1 and 2 films.
- E2E: start the voting as owner and see the change as member.
- Negative: someone who just lost ownership tries to start.

**Regression suite:** Yes.
**Requirement traceability:** CAP-012, BR-START-001, BR-START-002, AF-START-001, AF-START-002, AF-SUGGEST-005, INV-NIGHT-002, INV-SUGGEST-002, DEC-020, OQ-004; ADR009.
**Demo scope:** the owner starts, the member's page changes.
**Business value:** a clear moment at which choosing begins.
**Out of scope:** the notification (Story_023).

### Story_018 — Vote yes or no on each film

- **Epic:** E8 · **Delivery context:** MVP
- **Layer tags:** Database, Service, Front-End
- **Dependencies:** Story_017

**Description**
As a member
I want to say yes or no to each film
So that my opinion counts.

**Deliverables**
- A voting screen with one film at a time (poster, title, year, synopsis) and yes and no buttons.
- The group page shows whether you still have to vote and how many members are done.

**Business rules**
- BR-VOTE-001 Every vote is yes or no; films cannot be skipped permanently.
- BR-VOTE-003 Members vote on every film, including their own.
- BR-VOTE-004 During the voting, members do not see how others voted.

**Acceptance criteria**
1. Given an open voting, when a member votes on a film, then the vote is saved and the next film appears.
2. Given a member stops halfway, when they return later, then only the remaining films are shown.
3. Given a member has voted on every film, then they see that they are done and how many members have finished.
4. Given a vote can't be saved, then the film stays and the member is told.
5. Given another member's votes, when someone tries to read them directly, then they get nothing.
6. Given a screen reader, when it is used, then every film can be read and voted on.

**Test scenarios**
- Component: next film, last film, saving fails, a long synopsis scrolls.
- E2E: vote on part of the films, leave, return, finish.
- Authorization: vote with an account outside the group; read someone else's votes.

**Regression suite:** Yes.
**Requirement traceability:** CAP-010, CAP-014, INV-VOTE-001, AF-NIGHT-002, AF-VOTE-001, AF-VOTE-003, BR-VOTE-001…004, NFR-ACC-001, NFR-ACC-002, OQ-002, OQ-009; ADR009, ADR012.
**Demo scope:** vote on a list of films.
**Business value:** a quick and equal say for everyone.
**Out of scope:** swiping (Story_022), undo (Story_027), the result (Story_019).

### Story_019 — See which film won

- **Epic:** E8 · **Delivery context:** MVP
- **Layer tags:** Database, Service, Front-End
- **Dependencies:** Story_018

**Description**
As a member
I want to see the winner as soon as everyone has voted
So that we know what we're watching.

**Deliverables**
- The voting ends by itself after the last missing vote.
- The group page shows the winner and the other films ranked by yes votes.

**Business rules**
- BR-FINISH-001 The voting ends by itself once every current member has voted on every film.
- BR-FINISH-003 The film with the most yes votes wins.
- INV-NIGHT-003 Once a night is finished, its winner does not change and is the same for every member.

**Acceptance criteria**
1. Given one vote is missing, when it is given, then the voting ends and that member sees the winner.
2. Given a finished night, when any member opens the group, then they see the same winner and the number of yes votes per film, but not who voted what.
3. Given two or more films share the most yes votes, then one of them is picked at random, once, for everyone.
4. Given no film got a yes, then the page says there is no winner.
5. Given a finished night, when someone still tries to vote, then it is refused and the result is shown.

**Test scenarios**
- Component: a winner, a tie, no winner, ranking.
- E2E: two accounts vote on everything and see the same winner.
- Edge: the last two votes arrive at the same moment; refreshing after a tie keeps the winner.

**Regression suite:** Yes.
**Requirement traceability:** CAP-015, BR-FINISH-001, BR-FINISH-003, AF-FINISH-001, AF-FINISH-002, AF-VOTE-002, INV-NIGHT-003, DEC-018, DEC-026, OQ-008, OQ-009; ADR009.
**Demo scope:** the last vote reveals the winner.
**Business value:** the decision the app promises.
**Out of scope:** ending early (Story_020).

### Story_020 — End the voting early

- **Epic:** E8 · **Delivery context:** MVP
- **Layer tags:** Database, Service, Front-End, Security
- **Dependencies:** Story_019

**Description**
As the owner of a group
I want to end the voting before everyone has voted
So that one absent member doesn't block the evening.

**Deliverables**
- An "End voting" action for the owner, with a confirmation that says how many members haven't finished.

**Business rules**
- BR-FINISH-002 The owner can end the voting earlier; only the votes given so far count.

**Acceptance criteria**
1. Given an open voting, when the owner ends it and confirms, then the winner is based on the votes given so far.
2. Given nobody has voted yet, when the owner ends it, then there is no winner.
3. Given a regular member, then the action is not offered and a direct request is refused.

**Test scenarios**
- Component: shown to the owner only; the confirmation text.
- E2E: the owner votes, ends early and sees the result.
- Edge: the last vote arrives while the owner ends the voting.

**Regression suite:** Yes.
**Requirement traceability:** CAP-015, BR-FINISH-002, AF-FINISH-002, DEC-018; ADR009.
**Demo scope:** end a voting with one member missing.
**Business value:** the group always gets a result.

### Story_021 — Start a new night

- **Epic:** E8 · **Delivery context:** MVP
- **Layer tags:** Database, Service, Front-End, Security
- **Dependencies:** Story_019

**Description**
As the owner of a group
I want to start a new night after the result
So that we can choose again next time.

**Deliverables**
- A "New night" action for the owner on a finished night.

**Business rules**
- BR-NEW-001 The result stays visible until the owner starts a new night.
- BR-NEW-002 Suggestions and votes are not carried over to the new night.

**Acceptance criteria**
1. Given a finished night, with or without a winner, when the owner starts a new one, then the group has an empty night open for suggestions.
2. Given the new night, when members open the group, then the old result is gone and everyone can suggest 3 films again.
3. Given a regular member, then the action is not offered and a direct request is refused.
4. Given the owner taps twice, then only one new night is made and no new suggestions are lost.

**Test scenarios**
- Component: shown to the owner only, and only when finished.
- E2E: a full round, then a new night and a new suggestion.

**Regression suite:** Yes.
**Requirement traceability:** CAP-016, BR-NEW-001, BR-NEW-002, DEC-024; ADR009.
**Demo scope:** a second round in the same group.
**Business value:** the app stays useful after the first evening.

### Story_022 — Vote by swiping

- **Epic:** E8 · **Delivery context:** MVP
- **Layer tags:** Front-End
- **Dependencies:** Story_018

**Description**
As a member
I want to swipe films left or right
So that voting is quick and fun.

**Deliverables**
- Swiping right votes yes and left votes no, next to the existing buttons (ADR012).

**Business rules**
- BR-VOTE-002 Everything that can be done by swiping can also be done with buttons.

**Acceptance criteria**
1. Given a film, when the member swipes it far enough to the right or left, then a yes or no is saved and the next film appears.
2. Given a short swipe, when the member lets go, then the card returns and nothing is saved.
3. Given a card is being dragged, then an icon as well as a colour shows which vote it will be.
4. Given a long synopsis, when the member scrolls up or down, then it scrolls and no vote is given.
5. Given the vote can't be saved, then the card comes back with a message.
6. The buttons keep working as before.

**Test scenarios**
- Component: swipe past and short of the limit, in both directions; vertical movement.
- Device: swipe on the S24, near the screen edges (Android's back gesture) and with a long synopsis.
- Browser: drag with the mouse.

**Regression suite:** Yes.
**Requirement traceability:** CAP-014, BR-VOTE-002, AF-VOTE-003, NFR-ACC-002, DEC-022; ADR012.
**Demo scope:** swipe through a list on the phone.
**Business value:** the way of voting that sets Movie Night apart.

### Story_027 — Undo my last vote

- **Epic:** E8 · **Delivery context:** Nice-to-have
- **Layer tags:** Database, Service, Front-End
- **Dependencies:** Story_018

**Description**
As a member
I want to undo my last vote
So that a wrong tap or swipe doesn't count.

**Deliverables**
- An undo button on the voting screen that brings back the last film.

**Business rules**
- AF-VOTE-004 The member can undo their last vote while the voting is still open.

**Acceptance criteria**
1. Given a member just voted, when they tap undo, then that film returns and its vote is gone.
2. Given a member hasn't voted yet, then undo is not available.
3. Given the voting has ended, when a member tries to undo, then it is refused and the result is shown.

**Test scenarios**
- Component: undo after one vote and after the last film.
- E2E: vote no, undo, vote yes.

**Regression suite:** Yes.
**Requirement traceability:** CAP-014, AF-VOTE-004, OQ-003; ADR009.
**Demo scope:** undo a wrong vote.
**Business value:** forgiving to use, especially with swiping.

### Story_028 — Keep the voting fair when members join or leave

- **Epic:** E8 · **Delivery context:** Nice-to-have
- **Layer tags:** Database
- **Dependencies:** Story_019

**Description**
As a member
I want the voting to follow who is in the group
So that the result reflects the people who will be there.

**Deliverables**
- Leaving or being removed during the voting removes that member's votes, and ends the voting if everyone who is left is done.
- Someone who joins during the voting can vote and counts as a member.

**Business rules**
- BR-VOTE-005 Someone who joins during the voting can vote and counts as a member. The votes of someone who leaves no longer count.

**Acceptance criteria**
1. Given a member who voted, when they leave during the voting, then their votes don't count and their films stay in the list.
2. Given only one member still has to vote, when that member leaves or is removed, then the voting ends with a result.
3. Given someone joins during the voting, then the voting doesn't end until they have voted too, or the owner ends it.
4. Given a finished night, when a member leaves, then the result stays the same.
5. Given the last member leaves or the owner deletes the group, then this still works without errors.

**Test scenarios**
- E2E: a member leaves as the last one still to vote; a member joins halfway.
- Edge: the owner leaves during the voting and ownership moves on.

**Regression suite:** Yes.
**Requirement traceability:** CAP-014, CAP-015, BR-VOTE-005, AF-FINISH-003, INV-NIGHT-003, OQ-005; ADR009 §3.
**Demo scope:** the voting finishes when the last member still to vote leaves.
**Business value:** a fair result. Until this is built, the owner can still end the voting by hand.

---

## Epic E9 — Know when it's time to vote

- **Purpose:** members come back to the app at the right moment. This is the course's native feature.
- **Scope:** receiving the notification, opening it, stopping it at logout. Not: a switch in the app (settings work item, OQ-011).
- **Source requirements:** CAP-013, INT-NOTIFY-001, DEC-021, DEC-023, DEC-025, C-9, C-12; ADR011.

### Story_023 — Get a notification when voting starts

- **Epic:** E9 · **Delivery context:** MVP
- **Layer tags:** Device, Integration, Database, Service, Front-End, Security
- **Dependencies:** Story_017

**Description**
As a member
I want a notification on my phone when the voting in my group starts
So that I don't miss it.

**Deliverables**
- The first time a member opens a group, the app explains in one sentence what notifications are for, and then shows Android's own question.
- When the owner starts the voting, the other members get a notification with the group's name, also when the app is closed.
- The README describes this native feature and how to test it with one phone and a browser.
- **Start with a trial:** send one message from the database to one real phone. If that doesn't work reliably, use the fallback in ADR011 (R-13).

**Business rules**
- BR-NOTIFY-001 When voting starts, every member except the owner is notified.
- BR-NOTIFY-002 The notification arrives when the app is open, in the background or closed.
- BR-NOTIFY-003 Only members of the group at that moment are notified.
- BR-NOTIFY-005 Before Android's permission dialog appears, the app explains in one short sentence what the notifications are for.
- BR-START-003 The voting starts even if notifications cannot be delivered.

**Acceptance criteria**
1. Given a member who allowed notifications, when the owner starts the voting, then the member's phone shows a notification that names the group, with the app open, in the background and closed.
2. Given the owner, when they start the voting, then they get no notification.
3. Given a member who refused, then the app keeps working, doesn't ask again, and the group page shows that voting has started.
4. Given sending fails, when the owner starts the voting, then the voting starts anyway.
5. Given the browser or Expo Go, when the app is used there, then it asks nothing about notifications and works as before.
6. Given the README, when someone follows its steps with one phone and a browser, then they receive the notification.
7. Given the repository and the app, when they are searched, then the Firebase service account key is not in them.

**Test scenarios**
- Unit: allowed, refused, not supported; a new phone address is registered.
- Device: app open, in the background, swiped away, and with the phone locked.
- Negative: airplane mode, then online again; `pg_net` switched off while starting.
- Authorization: someone who left the group gets nothing.

**Regression suite:** Yes (unit); the device checks are done by hand.
**Requirement traceability:** CAP-013, INT-NOTIFY-001, BR-NOTIFY-001…003, BR-NOTIFY-005, BR-START-003, AF-NOTIFY-001, AF-NOTIFY-003, AF-NOTIFY-004, NFR-SEC-004, NFR-TEST-004, C-9, C-12, DEC-021, DEC-023, OQ-010; ADR011; course requirement 4.
**Demo scope:** start the voting in the browser and see the closed phone light up.
**Business value:** the native feature, at the moment it matters.
**Needed from the developer:** an Expo account, a Firebase project, `pg_net` switched on in Supabase, and a new Android build.
**Out of scope:** opening the group by tapping (Story_024).

### Story_024 — Open the group from the notification

- **Epic:** E9 · **Delivery context:** MVP
- **Layer tags:** Device, Front-End
- **Dependencies:** Story_023

**Description**
As a member
I want to tap the notification and land in the right group
So that I can vote straight away.

**Deliverables**
- Tapping the notification opens that group.

**Acceptance criteria**
1. Given the app is closed, in the background or open, when the member taps the notification, then that group opens.
2. Given the voting has ended by then, when the member taps it, then the group shows the result.
3. Given the member is no longer in that group, when they tap it, then the existing "not a member" message is shown.
4. Given the member opened the group this way, when they press back, then they come to their groups.
5. Given the app is started normally afterwards, then the old notification doesn't open the group again.

**Test scenarios**
- Unit: the right group opens; a message without a valid group is ignored.
- Device: tap from each of the three app states.

**Regression suite:** Yes (unit); the device checks are done by hand.
**Requirement traceability:** CAP-013 (steps 3–4), AF-NOTIFY-005, DEC-021; ADR011 §3.
**Demo scope:** from a locked phone to voting in one tap.
**Business value:** the shortest way to a vote.

### Story_025 — No notifications after logging out

- **Epic:** E9 · **Delivery context:** MVP
- **Layer tags:** Device, Service, Database, Security
- **Dependencies:** Story_023, Story_008

**Description**
As a member
I want notifications to stop when I log out
So that others using this phone don't see my groups.

**Deliverables**
- Logging out disconnects the phone from the account. After logging out offline, this happens as soon as the app is opened with a connection.
- Logging in with another account moves the phone to that account.

**Business rules**
- BR-NOTIFY-004 Logging out stops notifications for that user on that phone.
- INV-NOTIFY-001 A phone only receives notifications for the user who is logged in on it.

**Acceptance criteria**
1. Given a member logs out online, when voting starts in their group, then this phone gets no notification.
2. Given a member logged out offline, when the app is opened with a connection, then this phone gets no more notifications.
3. Given another account logs in on the phone, when voting starts, then only that account's groups give notifications.
4. Given logging out, when disconnecting the phone fails, then logging out still works.

**Test scenarios**
- Unit: online logout, offline logout with a later clean-up, a failing clean-up.
- Device: log out and start a voting from the browser; switch accounts.

**Regression suite:** Yes (unit); the device checks are done by hand.
**Requirement traceability:** CAP-013, BR-NOTIFY-004, INV-NOTIFY-001, AF-NOTIFY-002, BR-SESSION-004; ADR011 §2, R-15.
**Demo scope:** log out, start a voting, the phone stays quiet.
**Business value:** privacy on shared phones.
