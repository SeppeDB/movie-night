# ADR007 — Invite sharing through the React Native Share API only

- **Status:** Accepted
- **Date:** 2026-11-29
- **Work item:** `native-foundation`
- **Traceability:** CAP-004, BR-INVITE-001, AF-INVITE-001, AF-INVITE-002, DEC-004

> **Amended (2026-12-01):** in the browser `Share.share` uses the Web Share API where available; where it is missing it rejects and the existing error path shows the invite code (AF-WEB-001). See ADR008 §5.

> **Clarified (2026-12-29, Story_005):** Android reports every share as sent, also a cancelled one. The invite sheet therefore stays open after sharing as well.

## Context

`shareInvite` in `app/(app)/group/[id].tsx` builds a website link from `window.location` and falls back to `navigator.clipboard`. Both are browser-only, and the website is retired. The invite now contains only the group name and code (DEC-004).

## Decision

- Use React Native's **`Share.share({ message })`**, which opens the Android share sheet.
- Message format (single source of truth, in one helper function): `Join "<group name>" on Movie Night with code <INVITE CODE>`.
- Result handling:
  - `dismissedAction` / user cancels → no change (AF-INVITE-001);
  - an error → show a toast with the invite code so it can be passed on manually (AF-INVITE-002).
- No clipboard dependency is added: the invite code is already visible in the invite sheet.

## Alternatives considered

| Option | Why not |
| --- | --- |
| `expo-sharing` | Shares *files*, not text messages. |
| `expo-clipboard` fallback | Extra dependency for a rare case; the code is already on screen. |
| Share a deep link | Out of scope (no deep links / App Links in this work item). |

## Consequences

- No new dependency.
- The message builder is a pure function and gets a unit test.
