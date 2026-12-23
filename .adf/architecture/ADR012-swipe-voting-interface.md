# ADR012 — Swipe voting with React Native's own gestures, and the screens around it

- **Status:** Accepted
- **Date:** 2026-12-23
- **Work item:** `movie-nights`
- **Traceability:** CAP-010, CAP-011, CAP-014, CAP-015, BR-VOTE-001, BR-VOTE-002, AF-VOTE-001…004, NFR-ACC-001/002, NFR-COMP-002, NFR-TEST-003, DEC-022

## Context

- Members vote by swiping, and everything must also work with buttons, a screen reader and in the browser (DEC-022, NFR-ACC-001).
- The group page is already a large file.

## Decision

### 1. Swiping

- A `SwipeCard` component built with React Native's `PanResponder` and `Animated`. Both also run in the browser, and need no setup or extra package.
- It only reacts to a clearly horizontal movement, so a long synopsis can still scroll. Past a set distance the card flies off and counts as a vote; otherwise it springs back.
- **One path for every vote:** a swipe and a button call the same function. The buttons are always visible and carry labels, and the card's text is readable by a screen reader.
- While dragging, the card shows an icon as well as a colour for yes or no (NFR-ACC-002).
- A vote is saved straight away. If saving fails, the card comes back with a message (AF-VOTE-003).

### 2. Screens

| Route | Purpose |
| --- | --- |
| `group/[id]` (existing) | The night comes first, with the members below it |
| `group/[id]/suggest` | Search for a film and add it |
| `group/[id]/vote` | One card at a time, with yes, no and undo |

- What the group page shows per phase goes in its own component, `MovieNightSection`, so the page itself hardly grows.
- Starting and ending the voting use the existing `Dialog` for confirmation.
- New parts: `MovieNightSection`, `FilmRow`, `FilmPoster`, `SwipeCard` and `WinnerCard`, each in its own file with tests.

### 3. Testing

- Jest: each part, the phases, and swiping past and short of the limit.
- Cypress: suggesting, voting with the **buttons**, ending and starting again, with the two E2E accounts of ADR008.
- On a phone: the swipe itself, next to Android's back gesture at the screen edge.

## Alternatives considered

| Option | Why not |
| --- | --- |
| `react-native-gesture-handler` + `reanimated` | Smoother and already present through Expo Router, but needs a root wrapper and extra test setup for one simple gesture. **Fallback** if swiping feels poor on the phone. |
| A ready-made card swiper package | Another dependency for one component, with uncertain support for this React Native version. |
| Voting inside the group page | Not enough room for the poster and synopsis, and swiping would compete with scrolling. |

## Consequences

- No new package for swiping.
- The animation runs on the JavaScript side during dragging. With one card on screen this should be smooth enough; it is checked on the S24.
