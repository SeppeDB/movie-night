# ADR003 — Offline: connectivity state, read-through cache, no offline writes

- **Status:** Accepted
- **Date:** 2026-11-29
- **Work item:** `native-foundation`
- **Traceability:** CAP-005, CAP-002, BR-OFFLINE-001…004, INV-OFFLINE-001, INV-OFFLINE-002, DEC-006, DEC-007, DEC-009

> **Note (2026-12-01):** this decision also applies to the web build unchanged: AsyncStorage is backed by `localStorage` and NetInfo by `navigator.onLine` in the browser (ADR008).

> **Amended (2026-12-29, Story_006 to Story_008):**
> - Saving and reading the cache is in the hook `useCachedData`, not in the services, so a page can show old data and an error together.
> - There is no `profile` key: the profile is read from the stored login.
> - `clearCache()` removes the data of every user, instead of `clearUserCache(userId)`.
> - The banner is part of the app bar, and separately on the login screen.
> - Actions that need internet show a message instead of being disabled.
> - The web uses the browser's own signal (`connection.web.ts`) instead of NetInfo.

## Context

- While offline: a banner at the top, all read-only screens show the last loaded data, actions that change data are unavailable, nothing is queued (DEC-006, DEC-007).
- Cached data belongs to one user only and is wiped at logout (INV-OFFLINE-001, DEC-009).
- Reads today happen in `groupService` (`getMyGroups`, `getGroup`) and the profile comes from `useAuthStore`.

## Decision

### Connectivity

- Use **`@react-native-community/netinfo`** to observe the connection.
- A small Zustand store `useConnectivityStore` exposes `isOnline` (`isConnected && isInternetReachable !== false`). It is initialised once in the root layout.
- A shared `OfflineBanner` component, rendered once at the top of the app (below the status bar, above every screen), shows "You're offline" while `isOnline` is false.

### Cache (read-through)

- A **custom lightweight cache** module `src/services/cache.ts` on top of **`@react-native-async-storage/async-storage`** stores JSON snapshots under keys namespaced by user: `cache:<userId>:groups`, `cache:<userId>:group:<groupId>`, `cache:<userId>:profile`.
- Read functions in services follow one pattern: try the server → on success save the snapshot and return it; on a network failure return the cached snapshot (marked as cached), or an `OfflineError` when nothing is cached (AF-OFFLINE-001).
- When the connection comes back, screens that are focused reload their data (refresh on reconnect).
- `clearUserCache(userId)` removes every key with that user's prefix; called at logout and when the session is rejected.
- Only non-secret data is cached (names, group info). Tokens never go here (ADR002), so AsyncStorage is acceptable for this data.

### Writes

- Every mutating service function checks `isOnline` first and throws `OfflineError` when offline; nothing is queued.
- Screens disable or hide mutating actions while offline (buttons disabled, "+" button shows the offline message), using the same `isOnline` state.

## Alternatives considered

| Option | Why not |
| --- | --- |
| TanStack Query + persister | Powerful, but a new framework and caching model for a handful of reads; more to learn and test than the problem needs. |
| SQLite / local database | Overkill for read-only snapshots of a few small lists. |
| Queue writes and sync later | Explicitly rejected (DEC-007): conflicts (e.g. joining a group that was deleted). |
| Cache in Zustand only (memory) | Lost when the app restarts, so an offline cold start would show nothing. |

## Consequences

- New dependencies: `@react-native-community/netinfo`, `@react-native-async-storage/async-storage`.
- One consistent pattern for reads and writes in services; screens get a uniform "cached / offline" signal.
- Cache logic, the offline error path and `clearUserCache` must be unit-tested.
- Stale data is possible while offline by design; it refreshes on reconnect.
