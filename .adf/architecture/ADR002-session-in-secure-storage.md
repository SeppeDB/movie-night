# ADR002 — Supabase session in Android secure storage, kept alive until logout

- **Status:** Accepted
- **Date:** 2026-11-29
- **Work item:** `native-foundation`
- **Traceability:** CAP-001, CAP-002, BR-SESSION-001…004, NFR-SEC-001, C-3, C-5, DEC-003, DEC-009, DEC-010

> **Amended (2026-12-01):** on the web there is no Keystore; `secureSessionStorage.web.ts` stores the session in the browser's `localStorage` with the same interface, kept until logout (DEC-013, NFR-SEC-003). See ADR008 §3.

> **Amended (2026-12-29, Story_007, Story_008):** offline, logging out removes the stored login directly, because Supabase keeps it when it needs renewing and that fails. At the start, the app reads the stored user itself, because Supabase then says that nobody is logged in.

## Context

- Users must stay logged in until they log out (DEC-003).
- The course requires tokens in secure storage (Android Keystore), not AsyncStorage (C-3).
- `src/services/api.ts` currently stores the session in `window.localStorage`. On React Native `window` exists but `localStorage` does not, so the session would not persist.
- Supabase stores its whole session (access token, refresh token, user object) as one JSON string. On Android, `expo-secure-store` values are limited in size (warning above 2048 bytes; larger values may fail), and a Supabase session is often larger.
- Future sign-in methods (2FA, OAuth) must remain possible (C-5).

## Decision

1. Use **`expo-secure-store`** (Android Keystore–backed) as the Supabase auth storage, through a small storage adapter `secureSessionStorage` in `src/services/`.
2. The adapter **splits values into chunks** below the size limit (e.g. 1800 characters) stored under numbered keys (`<key>.0`, `<key>.1`, …) plus a chunk-count key, and joins them on read. Removing a key removes all its chunks. Everything stays inside secure storage.
3. Supabase client options on native: `persistSession: true`, `autoRefreshToken: true`, `detectSessionInUrl: false`.
4. Silent renewal follows the app lifecycle: an `AppState` listener calls `supabase.auth.startAutoRefresh()` when the app becomes active and `stopAutoRefresh()` when it goes to the background (Supabase's recommended React Native setup).
5. Logout: call `supabase.auth.signOut()` (revokes the refresh token on the server). If that fails because there is no connection, fall back to `signOut({ scope: 'local' })` so the phone is logged out anyway (DEC-010). Logout always also clears the offline cache (ADR003, DEC-009).
6. All sign-in logic stays behind `authService` / `useAuthStore`. Screens never call Supabase Auth directly, so 2FA (`supabase.auth.mfa`) and OAuth (`signInWithOAuth` + the app scheme from ADR004) can be added later without touching screens.

## Alternatives considered

| Option | Why not |
| --- | --- |
| AsyncStorage | Explicitly ruled out by the course for tokens (plain, unencrypted storage). |
| "LargeSecureStore" (encrypt session with an AES key kept in SecureStore, ciphertext in AsyncStorage) | Secure, and documented by Supabase, but adds crypto dependencies and still writes token data to AsyncStorage, which conflicts with the course wording. |
| Store only the refresh token in SecureStore and rebuild the session | Fights Supabase's storage model; more custom code and edge cases. |
| `react-native-keychain` | Needs custom native configuration; `expo-secure-store` is the Expo-native equivalent with the same Keystore backing. |

## Consequences

- New dependency: `expo-secure-store` (installed with `npx expo install`).
- Users stay logged in across app restarts; renewal happens in the foreground only, which is enough because tokens are refreshed when the app returns.
- Chunking logic must be unit-tested (write/read/remove, values above and below the limit, stale chunks after a shorter write).
- If the stored session cannot be read or the server rejects it, the user lands on the login screen (AF-SESSION-002) and the cache is cleared.
