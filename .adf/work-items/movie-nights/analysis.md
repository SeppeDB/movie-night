# Analysis — movie-nights

> Functional analysis for work item `movie-nights`. It describes **what** the app must support and **why**; technical choices belong in the architecture.
>
> All open questions were answered by the developer on 2026-12-23; the rules refer to the answers in section 9.

---

## 1. Purpose & Scope

### Naming Conventions

The conventions of `.adf/templates/analysis_template_v1.0.md` apply. `CAP`, `DEC` and `OQ` numbers continue from `native-foundation`, so an identifier has one meaning in the whole project.

### 1.1 Purpose

Movie Night lets people form groups, but a group cannot pick a film yet. This work item adds that: members suggest films, vote by swiping, and see one winner. When the group owner starts the voting, the other members get a notification on their phone.

### 1.2 Business Objective

- Solve the problem the app exists for: a quick and fair choice of film for a group.
- Deliver the course's native feature (requirement 4) as part of the core flow: a notification that brings members back to vote.

### 1.3 In Scope

- One current movie night per group, with the phases suggesting, voting and result (`CAP-010`).
- Searching for films and suggesting them, up to 3 per member (`CAP-011`).
- Starting the voting, by the group owner only (`CAP-012`).
- Notifying the other members when voting starts, also when the app is closed (`CAP-013`).
- Voting yes or no on each film, by swiping or with buttons (`CAP-014`).
- Ending the voting and showing the winner (`CAP-015`).
- Starting a new night, by the group owner only (`CAP-016`).

### 1.4 Out of Scope

- A history of past nights (`DEC-024`).
- Other notifications, such as new suggestions, results or new members.
- Planning a date, time or place for a night.
- Showing where a film can be streamed.
- The settings screen itself (separate work item, see `OQ-011`).
- Joining a group by QR code (no longer the native feature, see `DEC-025`).

### 1.5 Actors & Stakeholders

| Actor / Stakeholder | Description |
| --- | --- |
| `MEMBER` | Suggests films, votes and sees the result. |
| `OWNER` | A member who also starts the voting, can end it early and starts a new night. Called the "host" in conversation. |
| Evaluator (teacher) | Tests the notification using the README instructions. |
| Film database (TMDB) | Supplies film titles, posters, years and synopses. |

### 1.6 Assumptions

- A-3: The developer creates the free accounts this work item needs (TMDB, and those needed to deliver notifications).

### 1.7 Constraints

- C-9: The native feature must be described in the README, including how to test it (course requirement 4).
- C-10: Access keys for external services never appear in the app or the repository, except keys that are meant to be public.
- C-11: TMDB's terms require naming TMDB as the source of the film data.
- C-12: Ask for notification permission only when needed, explain why, use Android's own dialog and handle a refusal gracefully (course guidance).
- `C-7` and `DEC-016` of `native-foundation` apply: every non-native part also works in the browser, and a native-only part gets a simple web alternative.
- Existing UI conventions in `.adf/project-context.md` apply.

### 1.8 Dependencies

- Groups, membership and ownership (existing).
- `native-foundation`: web login is needed for the browser E2E tests and for testing the notification with one phone and a browser. Its offline stories define how the app behaves without a connection.
- The settings work item, for switching notifications on and off (`OQ-011`).

### 1.9 Source Material

- Developer decisions of 2026-12-23 (section 9).
- `README.md`, "About the project" and "Roadmap".
- `.adf/project-context.md`, including the course requirements and guidance.
- Current behaviour of groups (`supabase/001_groups.sql`, `supabase/002_group_management.sql`).

---

## 2. Domain Model

### 2.1 Domain Overview

```text
Group       1 --- 1    MovieNight (current)
MovieNight  1 --- 0..n Suggestion
Member      1 --- 0..3 Suggestion (per night)
Suggestion  1 --- 0..n Vote
Member      1 --- 0..1 Vote (per suggestion)
Member      1 --- 0..n NotificationDevice
```

### 2.2 Persistent Entities

#### 2.2.1 `MovieNight`

##### Functional Purpose

One round of choosing a film within a group, from the first suggestion to the winner.

##### Attributes

| Attribute | Type | Required | Default | Constraints | Functional Meaning |
| --- | --- | ---: | --- | --- | --- |
| `phase` | `NightPhase` | Yes | `SUGGESTING` | `SUGGESTING`, `VOTING` or `FINISHED` | What members can do now |
| `votingStartedAt` | DateTime | No | — | Set when voting starts | When the voting opened |
| `finishedAt` | DateTime | No | — | Set when voting ends | When the result became final |
| `winner` | Suggestion | No | — | A suggestion of this night | The chosen film |

##### Relationships

| Related Entity | Relationship | Mandatory | Functional Meaning |
| --- | --- | ---: | --- |
| `Group` | `1 : 1` (current night) | Yes | A night belongs to one group and disappears with it |
| `Suggestion` | `1 : 0..n` | No | The films to choose from |

##### Lifecycle

```text
SUGGESTING → VOTING → FINISHED → (new night) SUGGESTING
```

- `SUGGESTING → VOTING`: the owner starts the voting.
- `VOTING → FINISHED`: every member has voted on every film, or the owner ends the voting.
- After `FINISHED`, the owner starts a new, empty night.

##### Business Invariants

```text
INV-NIGHT-001
A group always has exactly one current night.

INV-NIGHT-002
A night never returns to an earlier phase.

INV-NIGHT-003
Once a night is FINISHED, its winner does not change and is the same for every member.
```

#### 2.2.2 `Suggestion`

##### Functional Purpose

A film that a member put forward for the current night. It keeps the film information needed to vote.

##### Attributes

| Attribute | Type | Required | Default | Constraints | Functional Meaning |
| --- | --- | ---: | --- | --- | --- |
| `film` | Film reference | Yes | — | A film found in the film database | Which film it is |
| `title` | String | Yes | — | — | Film title |
| `year` | Integer | No | — | May be unknown | Release year |
| `poster` | Image reference | No | — | May be missing | Poster |
| `synopsis` | String | No | — | May be missing | Short description |
| `suggestedBy` | Member | Yes | — | A member at the time of suggesting | Who suggested it |

##### Relationships

| Related Entity | Relationship | Mandatory | Functional Meaning |
| --- | --- | ---: | --- |
| `MovieNight` | `n : 1` | Yes | The night it was suggested for |
| `Vote` | `1 : 0..n` | No | The votes it received |

##### Business Invariants

```text
INV-SUGGEST-001
A member has at most 3 suggestions in one night. (DEC-019)

INV-SUGGEST-002
The suggestions of a night do not change once voting has started.
```

#### 2.2.3 `Vote`

##### Functional Purpose

One member's yes or no to one suggested film.

##### Attributes

| Attribute | Type | Required | Default | Constraints | Functional Meaning |
| --- | --- | ---: | --- | --- | --- |
| `choice` | `VoteChoice` | Yes | — | `YES` or `NO` | Whether the member wants to watch the film |
| `member` | Member | Yes | — | A member of the group | Who voted |

##### Relationships

| Related Entity | Relationship | Mandatory | Functional Meaning |
| --- | --- | ---: | --- |
| `Suggestion` | `n : 1` | Yes | The film voted on |

##### Business Invariants

```text
INV-VOTE-001
A member has at most one vote per suggestion.
```

#### 2.2.4 `NotificationDevice`

##### Functional Purpose

A phone on which a member agreed to receive notifications, so the message reaches the right person.

##### Attributes

| Attribute | Type | Required | Default | Constraints | Functional Meaning |
| --- | --- | ---: | --- | --- | --- |
| `member` | User | Yes | — | The user logged in on that phone | Who receives the message |
| `address` | String | Yes | — | Unique per phone | Where the message is delivered |

##### Business Invariants

```text
INV-NOTIFY-001
A phone only receives notifications for the user who is logged in on it.
```

---

## 3. Functional Capabilities

### 3.1 `CAP-010` ViewMovieNight

#### Objective

Show members where the night stands and what they can do now.

#### Capability Trigger

A member opens a group.

#### Actors

`MEMBER`, `OWNER`.

#### Authorization

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| `MEMBER`, `OWNER` | Yes | Only for groups they belong to |
| Anyone else | No | — |

#### Functional Flow

1. The member opens a group.
2. The group page shows the current night in its phase: the suggested films, the voting, or the winner.
3. It shows the action that fits: suggest a film, vote, or (for the owner) move the night on.

#### Alternative Flows

```text
AF-NIGHT-001 — No suggestions yet
The page says there are no films yet and offers to suggest one.

AF-NIGHT-002 — Member has voted on everything
The page shows that the member is done and how many members have finished. (OQ-009)
```

#### Business Rules

```text
BR-NIGHT-001
Every group has a night open for suggestions without anyone having to start it, including groups that already exist. (DEC-017)

BR-NIGHT-002
Members see the latest state when they open the group or refresh the page. (OQ-012)
```

### 3.2 `CAP-011` SuggestFilm

#### Objective

Let every member put forward the films they want to watch.

#### Capability Trigger

A member chooses to suggest a film.

#### Actors

`MEMBER`, `OWNER`, film database.

#### Authorization

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| `MEMBER`, `OWNER` | Yes | The night is `SUGGESTING` and they have fewer than 3 suggestions |

#### Functional Flow

1. The member searches for a film by title.
2. The app shows matching films with poster, title and year.
3. The member picks a film.
4. The film appears in the night's list for every member.

#### Alternative Flows

```text
AF-SUGGEST-001 — Nothing found
The app says no films were found, and the member can search again.

AF-SUGGEST-002 — Limit reached
A member with 3 suggestions cannot add another and is told why.

AF-SUGGEST-003 — Film already suggested
The film is not added twice and the member is told it is already in the list. (OQ-006)

AF-SUGGEST-004 — Film database unavailable
The app shows an error and lets the member try again. The rest of the group page keeps working.

AF-SUGGEST-005 — Voting started in the meantime
The suggestion is refused and the page shows the voting.
```

#### Business Rules

```text
BR-SUGGEST-001
A member can suggest at most 3 films per night. (DEC-019)

BR-SUGGEST-002
Films can only be suggested while the night is SUGGESTING.

BR-SUGGEST-003
A film can be in a night only once. (OQ-006)

BR-SUGGEST-004
Until voting starts, members can remove their own suggestions and the owner can remove any suggestion. (OQ-007)
```

#### Postconditions

- The film is in the current night, or nothing has changed and the member knows why.

### 3.3 `CAP-012` StartVoting

#### Objective

Close the list of films and let the group vote.

#### Capability Trigger

The owner chooses to start the voting.

#### Actors

`OWNER`.

#### Authorization

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| `OWNER` | Yes | The night is `SUGGESTING` and has enough films |
| `MEMBER` | No | — |

#### Functional Flow

1. The owner chooses to start the voting.
2. The app asks for confirmation, because no films can be added afterwards.
3. The night changes to `VOTING`.
4. The other members are notified (`CAP-013`).

#### Alternative Flows

```text
AF-START-001 — Too few films
The voting cannot start and the owner sees how many films are needed. (OQ-004)

AF-START-002 — Ownership has moved
If the user is no longer the owner, the action is refused.
```

#### Business Rules

```text
BR-START-001
Only the group owner can start the voting. (DEC-020)

BR-START-002
A night needs at least 2 films before voting can start. (OQ-004)

BR-START-003
The voting starts even if notifications cannot be delivered. (OQ-010)
```

### 3.4 `CAP-013` NotifyVotingStarted

#### Objective

Bring members back to the app to vote. This is the course's native feature (requirement 4).

#### Capability Trigger

The voting of a night has started (`VotingStarted`).

#### Actors

`MEMBER` (receives the notification).

#### Authorization

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| `MEMBER` | Receives | Allowed notifications on the phone and is logged in there |
| `OWNER` | No | Started the voting themselves (DEC-023) |

#### Preconditions

- The member agreed to notifications through Android's own dialog.

#### Functional Flow

1. The voting starts.
2. Every other member gets a notification that names the group and says voting has started.
3. The member taps it.
4. The app opens on that group, ready to vote.

#### Alternative Flows

```text
AF-NOTIFY-001 — Permission refused
The app keeps working without notifications. The member sees that voting has started when opening the group.

AF-NOTIFY-002 — Member is logged out
No notification arrives on that phone.

AF-NOTIFY-003 — Phone is offline
The notification arrives once the phone is online again, if the delivery service still has it.

AF-NOTIFY-004 — In the browser
The web version sends no notifications; the group page shows that voting has started. (DEC-016)

AF-NOTIFY-005 — Tapped after the voting ended
The app opens the group and shows its current state.
```

#### Business Rules

```text
BR-NOTIFY-001
When voting starts, every member except the owner is notified. (DEC-023)

BR-NOTIFY-002
The notification arrives when the app is open, in the background or closed. (DEC-021)

BR-NOTIFY-003
Only members of the group at that moment are notified.

BR-NOTIFY-004
Logging out stops notifications for that user on that phone.

BR-NOTIFY-005
Before Android's permission dialog appears, the app explains in one short sentence what the notifications are for. (C-12; timing: OQ-010)
```

#### Limits

- One notification per member device for each night.

### 3.5 `CAP-014` VoteOnFilms

#### Objective

Let every member give a quick opinion on every film.

#### Capability Trigger

A member opens the voting, from the group page or the notification.

#### Actors

`MEMBER`, `OWNER`.

#### Authorization

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| `MEMBER`, `OWNER` | Yes | The night is `VOTING` |

#### Functional Flow

1. The member sees one film at a time, with poster, title, year and synopsis.
2. The member swipes right or taps yes to vote yes, or swipes left or taps no to vote no.
3. The next film appears.
4. After the last film, the member sees that they are done.

#### Alternative Flows

```text
AF-VOTE-001 — Stopping halfway
Votes already given are kept. The member continues later with the remaining films.

AF-VOTE-002 — Voting ended in the meantime
The vote is refused and the result is shown.

AF-VOTE-003 — Vote cannot be saved
The member is told, and the film stays open to vote on.

AF-VOTE-004 — Undo
The member can undo their last vote while the voting is still open. (OQ-003)
```

#### Business Rules

```text
BR-VOTE-001
Every vote is yes or no; films cannot be skipped permanently.

BR-VOTE-002
Everything that can be done by swiping can also be done with buttons. (DEC-022)

BR-VOTE-003
Members vote on every film, including their own. (OQ-002)

BR-VOTE-004
During the voting, members do not see how others voted. (OQ-009)

BR-VOTE-005
Someone who joins during the voting can vote and counts as a member. The votes of someone who leaves no longer count. (OQ-005)
```

### 3.6 `CAP-015` FinishVoting

#### Objective

Turn the votes into one clear winner.

#### Capability Trigger

The last missing vote is given, or the owner ends the voting.

#### Actors

`OWNER` (to end it early), `MEMBER` (sees the result).

#### Authorization

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| `OWNER` | Yes | Can end the voting while the night is `VOTING` |
| `MEMBER` | No | Can only trigger the end by giving the last missing vote |

#### Functional Flow

1. Every member has voted on every film, or the owner ends the voting and confirms.
2. The film with the most yes votes becomes the winner.
3. The night changes to `FINISHED`.
4. Members see the winner and the other films ranked by yes votes.

#### Alternative Flows

```text
AF-FINISH-001 — Tie
One of the tied films is picked at random, once, and is the winner for everyone. (DEC-026)

AF-FINISH-002 — No film got a yes
There is no winner. The page says so and the owner can start a new night. (OQ-008)

AF-FINISH-003 — The last member still to vote leaves the group
The voting ends, because everyone who is left has voted. (OQ-005)
```

#### Business Rules

```text
BR-FINISH-001
The voting ends by itself once every current member has voted on every film. (DEC-018)

BR-FINISH-002
The owner can end the voting earlier; only the votes given so far count. (DEC-018)

BR-FINISH-003
The film with the most yes votes wins.
```

### 3.7 `CAP-016` StartNewNight

#### Objective

Let the group choose again next time.

#### Capability Trigger

The owner chooses to start a new night.

#### Actors

`OWNER`.

#### Authorization

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| `OWNER` | Yes | The night is `FINISHED` |
| `MEMBER` | No | — |

#### Functional Flow

1. The owner chooses to start a new night.
2. A new, empty night opens for suggestions.
3. The previous result is no longer shown.

#### Business Rules

```text
BR-NEW-001
The result stays visible until the owner starts a new night. (DEC-024)

BR-NEW-002
Suggestions and votes are not carried over to the new night.
```

---

## 4. Validation & Error Behaviour

### 4.1 Validation Principles

- Limits, phases and ownership are checked where the data is kept, not only on screen, so two people acting at once cannot break a rule.
- A refused action changes nothing, tells the user why in one short sentence, and shows the current state.

### 4.2 Error Categories

| Error Category | Meaning |
| --- | --- |
| AUTHORIZATION_ERROR | Not a member, or not the owner |
| CONFLICT | The night has moved to another phase, or the film is already suggested |
| BUSINESS_RULE_VIOLATION | Suggestion limit reached, or too few films |
| TECHNICAL_FAILURE | No connection, or an external service is unavailable |

### 4.3 Partial Failure Behaviour

- Starting the voting and notifying members are separate: a failed notification does not undo the start (OQ-010).
- Ending the voting and choosing the winner happen together or not at all.

---

## 5. Security & Data Protection

### 5.1 Authentication Requirements

Every capability requires a logged-in user, including searching for films.

### 5.2 Authorization Model

Only members see a group's night, suggestions and result. Only the owner starts the voting, ends it early and starts a new night. If ownership moves, these rights move with it.

### 5.3 Sensitive Data

- Individual votes: other members do not see them (OQ-009).
- Notification addresses: not visible to other users.
- Access keys of external services: see `C-10`.

### 5.4 Audit Requirements

None requested.

### 5.5 Data Retention & Deletion

- Deleting a group deletes its night, suggestions and votes.
- A phone's notification address is removed when the user logs out.

---

## 6. Integrations & External Dependencies

### 6.1 `INT-FILM-001` Film database (TMDB)

- **Purpose:** find films and supply title, year, poster and synopsis (`DEC-027`).
- **Direction:** inbound.
- **Trigger:** a member searches for a film.
- **Information exchanged:** search text out; film details in. No personal data is sent.
- **Failure behaviour:** `AF-SUGGEST-004`. Films already suggested stay visible.
- **Timing:** results appear while the member waits.

### 6.2 `INT-NOTIFY-001` Notification delivery

- **Purpose:** deliver a notification to phones where the app may be closed (`DEC-021`).
- **Direction:** outbound.
- **Trigger:** `VotingStarted`.
- **Information exchanged:** the phone's notification address, the group's name, and which group to open.
- **Failure behaviour:** the voting continues; members see it in the app.
- **Timing:** delivery normally follows right away, but is not guaranteed by the delivery service.

---

## 7. Business Events

| Event | Triggering Business Fact | Relevant Information | Potential Consumers |
| --- | --- | --- | --- |
| `FilmSuggested` | A member added a film | Night, film, member | Group page |
| `VotingStarted` | The owner started the voting | Group, night | `CAP-013`, group page |
| `VoteCast` | A member voted on a film | Night, progress | `CAP-015` |
| `VotingFinished` | The voting ended | Night, winner | Group page |
| `NightStarted` | The owner opened a new night | Group, night | Group page |

---

## 8. Non-Functional Requirements

### 8.1 Security

```text
NFR-SEC-004
No secret key for the film database or notification delivery can be found in the app, the web build or the repository. (C-10)
```

### 8.2 Accessibility

```text
NFR-ACC-001
Every film card, vote button and result can be used with a screen reader; voting never depends on a swipe. (DEC-022, course guidance)

NFR-ACC-002
Phase, vote and winner are never shown by colour alone.
```

### 8.3 Compatibility

```text
NFR-COMP-002
Everything except receiving notifications works on Android and in the browser, at widths of 360, 384 and 412 dp.
```

### 8.4 Testability

```text
NFR-TEST-003
Suggesting, voting, ending the voting and starting a new night are covered by browser E2E tests.

NFR-TEST-004
The README lets an evaluator test the notification with one phone, using a browser and a second account to start the voting. (C-9)
```

---

## 9. Open Questions & Decisions

| ID | Question / Decision | Status | Decision / Answer | Owner |
| --- | --- | --- | --- | --- |
| DEC-017 | How does a new night begin? | RESOLVED | Every group always has a night open for suggestions. | Developer |
| DEC-018 | When does the voting end? | RESOLVED | When every member has voted on every film, or earlier when the owner ends it. | Developer |
| DEC-019 | How many films can a member suggest per night? | RESOLVED | Up to 3. | Developer |
| DEC-020 | Who can start the voting? | RESOLVED | Only the group owner. | Developer |
| DEC-021 | Must the notification arrive when the app is closed? | RESOLVED | Yes. | Developer |
| DEC-022 | How do members vote? | RESOLVED | By swiping, with yes and no buttons as well. | Developer |
| DEC-023 | Who is notified when voting starts? | RESOLVED | Every member except the owner. | Developer |
| DEC-024 | What happens after the result? | RESOLVED | It stays visible until the owner starts a new night. No history. | Developer |
| DEC-025 | Which native feature satisfies course requirement 4? | RESOLVED | Notifications. Replaces QR joining (`DEC-005`), so `OQ-001` no longer needs an answer. | Developer |
| DEC-026 | What happens on a tie? | RESOLVED | One of the tied films is picked at random. | Developer |
| DEC-027 | Where does film information come from? | RESOLVED | TMDB. | Developer |
| OQ-002 | Do members vote on their own suggestions? | RESOLVED | Yes, everyone votes on every film. | Developer |
| OQ-003 | Can a vote be changed? | RESOLVED | Only the last one can be undone, while voting is open. | Developer |
| OQ-004 | How many films are needed to start the voting? | RESOLVED | At least 2. | Developer |
| OQ-005 | What if someone joins or leaves during the voting? | RESOLVED | A new member can vote and counts. A leaver's votes no longer count, but their films stay. | Developer |
| OQ-006 | Can the same film be suggested twice in one night? | RESOLVED | No. | Developer |
| OQ-007 | Who can remove a suggestion? | RESOLVED | Whoever suggested it, and the owner, until voting starts. | Developer |
| OQ-008 | What if no film gets a yes? | RESOLVED | No winner; the owner starts a new night. | Developer |
| OQ-009 | What do members see about each other's votes? | RESOLVED | During voting only how many members are done; afterwards only the number of yes votes per film. | Developer |
| OQ-010 | When does the app ask for notification permission, and what if delivery fails? | RESOLVED | Ask the first time a member opens a group; a failed notification never stops the voting. | Developer |
| OQ-011 | Where can members switch notifications off inside the app? | RESOLVED | On the settings screen, in the settings work item. Until then through Android's settings. | Developer |
| OQ-012 | Do screens update live while others suggest or vote? | RESOLVED | No, only when opening or refreshing the group. | Developer |

---

## 10. Traceability

| Analysis ID | Source Requirement | Related Architecture | Related Epic / Story | Related Test |
| --- | --- | --- | --- | --- |
| CAP-010 ViewMovieNight | README roadmap; DEC-017; OQ-009, OQ-012 | — | — | — |
| CAP-011 SuggestFilm | README roadmap; DEC-019, DEC-027; OQ-006, OQ-007 | — | — | — |
| CAP-012 StartVoting | DEC-020; OQ-004 | — | — | — |
| CAP-013 NotifyVotingStarted | Course requirement 4; DEC-021, DEC-023, DEC-025; OQ-010, OQ-011 | — | — | — |
| CAP-014 VoteOnFilms | README roadmap; DEC-022; OQ-002, OQ-003, OQ-005, OQ-009 | — | — | — |
| CAP-015 FinishVoting | DEC-018, DEC-026; OQ-005, OQ-008 | — | — | — |
| CAP-016 StartNewNight | DEC-024 | — | — | — |
| NFR-SEC-004 | C-10 | — | — | — |
| NFR-ACC-001, NFR-ACC-002 | Course accessibility guidance; DEC-022 | — | — | — |
| NFR-COMP-002 | C-7, DEC-016 | — | — | — |
| NFR-TEST-003, NFR-TEST-004 | Course E2E requirement; course requirement 4; C-9 | — | — | — |
