# Architecture — Movie Night

- **Last updated:** 2026-12-23 (movie nights and push notifications — ADR009…ADR012)
- **Covers work items:** `native-foundation`, `movie-nights`
- **Inputs:** `.adf/project-context.md`, `.adf/work-items/native-foundation/analysis.md`, `.adf/work-items/movie-nights/analysis.md`

## 1. Overview

Movie Night is one **Expo (React Native)** codebase delivered as a native **Android app** and as a **web/PWA** build (React Native Web, GitHub Pages). Both talk directly to **Supabase** (Auth + PostgreSQL with Row Level Security and SQL functions). There is no custom backend server; one small Supabase Edge Function keeps the TMDB token out of the app (ADR010). Every non-native feature works on both; native-only features get a simple web alternative (ADR008).

```text
Member (Android phone or browser)
   │
   ▼
Movie Night app (Expo / React Native, same code on both)
   ├── Login session   ← Android Keystore (ADR002) | browser localStorage (ADR008)
   ├── Data cache      ← AsyncStorage (ADR003; localStorage on the web)
   ├── Share           ← Android share sheet | Web Share API, else show code (ADR007, ADR008)
   ├── HTTPS → Supabase Auth + Database (RLS, SQL functions)      (ADR009)
   └── HTTPS → Edge Function search-films → TMDB                  (ADR010)
Database (voting starts) → Expo Push Service → FCM → members' phones  (ADR011)
Developer → EAS Build → APK → GitHub Release → Evaluator          (ADR004)
Developer → push main → GitHub Actions → GitHub Pages (PWA)       (ADR008)
Developer → npm run e2e → Cypress → built web app → Supabase     (ADR008)
```

Diagrams (draw.io, C4):

- `C4-1-system-context.drawio` — people and external systems
- `C4-2-containers.drawio` — Android app, web app, storage, Supabase services, build, hosting and E2E tests
- `C4-3-app-components.drawio` — inside the app: screens, stores, services, storage

## 2. Architecture decisions

| ADR | Decision | Status |
| --- | --- | --- |
| [ADR001](ADR001-native-android-app-with-expo.md) | Native Android app with Expo (managed, generated native projects); ~~web build retired~~ | Accepted, partly superseded by ADR008 |
| [ADR002](ADR002-session-in-secure-storage.md) | Supabase session in `expo-secure-store` (chunked), auto-refresh tied to app lifecycle, logout with local fallback | Accepted, amended by ADR008 (web) |
| [ADR003](ADR003-offline-cache-and-connectivity.md) | NetInfo connectivity store, offline banner, read-through cache in AsyncStorage per user, no offline writes | Accepted |
| [ADR004](ADR004-app-identity-and-apk-distribution.md) | App identity in `app.json` (package `be.ucll.movienight`); APK via EAS Build `preview` profile, published as a GitHub Release | Accepted |
| [ADR005](ADR005-native-film-grain-overlay.md) | Film grain as a tiled PNG overlay in the root layout | Accepted, amended by ADR008 (also on the web) |
| [ADR006](ADR006-testing-strategy.md) | Jest (`jest-expo`) + React Native Testing Library; manual device checks; CI runs type check and tests; ~~Cypress removed~~ | Accepted, partly superseded by ADR008 |
| [ADR007](ADR007-native-invite-sharing.md) | Invite sharing via React Native `Share` with a text-only message | Accepted, amended by ADR008 |
| [ADR008](ADR008-universal-app-web-and-cypress-e2e.md) | Universal app: Android + web/PWA from one codebase; platform files (`*.web.ts`) for single-platform APIs; web login in `localStorage`; one grain; Cypress E2E locally with two test accounts | Accepted |
| [ADR009](ADR009-movie-night-data-and-rules.md) | Movie night data and rules in the database, reached only through SQL functions; the outcome is stored once | Accepted |
| [ADR010](ADR010-film-search-through-edge-function.md) | TMDB film search through one Edge Function that holds the token | Accepted |
| [ADR011](ADR011-push-notifications.md) | Push notifications: database → Expo Push Service → FCM; `expo-notifications` in the Android build | Accepted |
| [ADR012](ADR012-swipe-voting-interface.md) | Swiping with `PanResponder` and `Animated`, always with buttons too; separate suggest and vote screens | Accepted |

## 3. Technology stack

| Area | Choice | Change |
| --- | --- | --- |
| Platform | Expo SDK 58, React Native 0.88, React 19.3 | — |
| Navigation | Expo Router 58 (Stack + headless Tabs), static web output | — |
| State | Zustand 5: `useAuthStore`, **`useConnectivityStore`** | + connectivity store |
| Backend | Supabase JS 2.118 (Auth, PostgREST, RPC) | Native auth storage |
| Secure storage | **`expo-secure-store`** (Android); `localStorage` via `secureSessionStorage.web.ts` (web) | New |
| Cache storage | **`@react-native-async-storage/async-storage`** | New |
| Connectivity | **`@react-native-community/netinfo`** | New |
| Splash | **`expo-splash-screen`** | New |
| Build/distribution | **EAS Build** (`eas-cli` via `npx`), GitHub Releases | New |
| Tests | **Jest + `jest-expo` + `@testing-library/react-native`**; **Cypress 13** E2E on the web (`start-server-and-test`) | Jest new; Cypress kept and reworked (ADR008) |
| Web hosting | GitHub Pages (`/movie-night`), PWA manifest + service worker | Kept (ADR008) |
| Storybook | Storybook 10 + `react-native-web` (component workbench) | — |
| Film data | **TMDB API** through the Edge Function `search-films` (Deno) | New (`movie-nights`) |
| Notifications | **`expo-notifications`**, Expo Push Service, Firebase Cloud Messaging, `pg_net` in PostgreSQL | New (`movie-nights`) |

All new runtime modules are installed with `npx expo install` (versions matched to SDK 58) and are available in Expo Go, except remote notifications: those need an Android build (ADR011). A module without web support needs a `*.web.ts` service variant or a web alternative (ADR008).

## 4. Solution baseline

### 4.1 Layers inside the app

```text
app/ (screens, Expo Router)  →  src/state (Zustand stores)  →  src/services (Supabase + device APIs)
        ↑ src/components (UI)                                       ↓
                                              Supabase · SecureStore · AsyncStorage · NetInfo · Share
```

Rules:

- Screens never call Supabase or device storage directly; they use services and stores.
- All authentication goes through `authService` and `useAuthStore` (prepares for 2FA/OAuth, C-5).
- Every service function that needs the server first calls `requireConnection`. `useCachedData` saves what was read and shows it when the server can't be reached.
- Single-platform APIs live in a service with a platform file (`name.ts` / `name.web.ts`, same interface). Screens and stores never check the platform; browser globals only appear in `*.web.ts` files and `app/+html.tsx` (ADR008).

### 4.2 Impacted components (`native-foundation`)

| Component | Change | ADR |
| --- | --- | --- |
| `app.json`, `eas.json` | Identity, package name, scheme, adaptive icon, splash; keep the web settings; `preview` APK profile | ADR001, ADR004, ADR008 |
| `src/services/api.ts` | Native auth options with the secure storage adapter; AppState auto-refresh | ADR002 |
| `src/services/secureSessionStorage.ts` (new) | Chunked SecureStore adapter | ADR002 |
| `src/services/secureSessionStorage.web.ts` (new) | Same adapter on `localStorage`, safe during static export | ADR008 |
| `src/services/authService.ts`, `src/state/useAuthStore.ts` | Logout with local fallback; clear cache on logout / rejected session | ADR002, ADR003 |
| `src/services/cache.ts`, `src/hooks/useCachedData.ts` (new) | Per-user JSON snapshots; `clearCache` | ADR003 |
| `src/services/groupService.ts` | `requireConnection` for reads and writes | ADR003 |
| `src/state/useConnectivityStore.ts` (new) | `isOnline`, from NetInfo or the browser (`connection.ts` / `.web.ts`) | ADR003 |
| `src/components/OfflineBanner.tsx` (new) | "You're offline" banner | ADR003 |
| `app/_layout.tsx` | Init connectivity + auto-refresh; render the grain overlay (the offline banner is in `AppBar`) | ADR002, ADR003, ADR005 |
| Screens (`(tabs)/index.tsx`, `(tabs)/settings.tsx`, `group/[id].tsx`) | Cached/offline states; changing something offline gives a message | ADR003 |
| `app/(app)/group/[id].tsx` | Share via `Share.share` with text-only message | ADR007 |
| `app/+html.tsx` | Kept; CSS grain removed (only `GrainOverlay`) | ADR005, ADR008 |
| `public/sw.js`, `public/manifest.json`, `public/icons/`, `.github/workflows/deploy.yml` | Kept (web/PWA delivery) | ADR008 |
| `cypress/`, `cypress.config.mjs`, `cypress.env.example.json` (new), `package.json` scripts (`e2e`), `.gitignore` (`cypress.env.json`) | E2E setup reworked: login command, data cleanup, specs per feature area | ADR008 |
| Screens and components | Stable `testID`s for elements used by E2E tests | ADR008 |
| `.github/workflows/ci.yml` (new) | Type check + Jest on push / PR (next to the deploy workflow; no Cypress) | ADR006, ADR008 |
| `assets/` (new) | App icon, adaptive icon foreground, splash image, grain texture | ADR004, ADR005 |
| `README.md` | Android install instructions, APK link, web link, demo login, how to run the tests (incl. E2E) | ADR004, ADR008 |

### 4.3 Impacted components (`movie-nights`)

| Component | Change | ADR |
| --- | --- | --- |
| `supabase/003_movie_nights.sql` (new) | Nights, suggestions, votes, functions, triggers | ADR009 |
| A new numbered script in `supabase/`, e.g. `…_push_notifications.sql` | `push_devices`, register/remove functions, sending from `start_voting` | ADR011 |
| `supabase/functions/search-films/` (new) | TMDB search; excluded from `tsconfig.json` and Jest | ADR010 |
| `src/types/MovieNight.ts`, `src/types/Film.ts` (new) | Types for nights and films | ADR009, ADR010 |
| `src/services/movieNightService.ts`, `filmService.ts` (new) | Night functions; film search | ADR009, ADR010 |
| `src/services/pushService.ts`, `pushService.web.ts` (new) | Permission, registering, tapping; nothing on the web or in Expo Go | ADR011 |
| `src/hooks/useMovieNight.ts` (new) | Load and refresh the night | ADR009 |
| `src/components/` (new parts) | `MovieNightSection`, `FilmRow`, `FilmPoster`, `SwipeCard`, `WinnerCard` | ADR012 |
| `app/(app)/group/[id].tsx` | Shows `MovieNightSection`; asks for notification permission the first time | ADR011, ADR012 |
| `app/(app)/group/[id]/suggest.tsx`, `vote.tsx` (new) | Search and voting screens | ADR012 |
| `app/(app)/group/[id]/members.tsx` (new) | Member list, moved from the group page; same saved data (`group:<id>`) | REF-002 |
| `app/_layout.tsx` | Registers the phone, and takes it off the list while nobody is logged in (`usePushRegistration`) | ADR011 |
| `app/(app)/_layout.tsx` | Opens the group when a notification is tapped | ADR011 |
| `app/(app)/(tabs)/settings.tsx` | "About" block that names TMDB | ADR010 |
| `app.json`, `google-services.json` (new), `assets/` | Expo project id, notification plugin, icon | ADR011 |
| `cypress/e2e/movie-night.cy.ts` (new) | Suggest, vote, end, new night | ADR012 |
| `README.md` | Native feature, how to test it, TMDB as source | ADR010, ADR011 |

### 4.4 Interfaces

| Interface | Direction | Notes |
| --- | --- | --- |
| Supabase Auth | App ↔ Supabase | Email + password today; session stored via the SecureStore adapter |
| Supabase Database (PostgREST + RPC) | App ↔ Supabase | Groups unchanged (C-4); movie nights only through RPC (ADR009) |
| Edge Function `search-films` | App → Supabase → TMDB | Logged-in users only; returns a trimmed list (ADR010) |
| TMDB images | App → TMDB | Posters over HTTPS |
| Expo Push Service | Database → Expo → FCM → phone | Group name and id only (ADR011) |
| Android Keystore (`expo-secure-store`) | App → device | Session only (Android) |
| Browser `localStorage` | Web app → browser | Session (web) and cache (via AsyncStorage) |
| AsyncStorage | App → device | Non-secret cache only, namespaced per user |
| NetInfo | Device → app | Connectivity events |
| Android share sheet / Web Share API | App → device / browser | Text message only; no Web Share → show code |
| EAS Build → GitHub Releases | Developer → evaluator | APK distribution |
| GitHub Actions → GitHub Pages | Developer → users | Web/PWA hosting on push to `main` |
| Cypress → built web app | Developer machine | E2E tests against `localhost:4173/movie-night` (`vite preview`) and the real Supabase project |

## 5. Constraints

- Android (native) and modern browsers (web/PWA) from one codebase (C-1, C-7); Expo managed workflow, no custom native code (ADR001, ADR008).
- End-to-end tests run in the browser with Cypress, locally only (C-8, ADR008).
- `native-foundation` leaves the backend schema and rules unchanged (C-4); `movie-nights` only adds to them.
- Night rules are enforced in the database; the app only presents them (ADR009).
- No TMDB token or Firebase service account key in the app or the repository (C-10).
- TMDB is named as the source in the app (C-11), and its data is not kept for more than 6 months.
- Tokens in Keystore-backed storage on Android (C-3), in `localStorage` on the web (NFR-SEC-003); cached data contains no secrets.
- Future 2FA/OAuth must stay possible (C-5): central auth service, fixed app scheme `movienight`.
- Existing UI conventions (C-6): dark poster theme, Android patterns, tap targets ≥ 48 dp, `StyleSheet` at the bottom of each file.

## 6. Security validation (non-negotiables)

| Check | Result |
| --- | --- |
| No secret/service-role key in the app | ✅ Only the publishable key (ADR004, NFR-SEC-002) |
| Tokens stored in Keystore-backed storage, not AsyncStorage | ✅ ADR002 (Android) |
| Web login storage | ⚠️ Accepted: `localStorage` (no Keystore in browsers), removed at logout; no third-party scripts, React escapes output (ADR008, R-9) |
| E2E test credentials | ✅ Git-ignored `cypress.env.json`; dedicated test accounts, not the demo or a real password; no service-role key (ADR008) |
| Session revoked on logout; local logout when offline | ✅ ADR002 |
| Data access enforced server-side (RLS + SQL functions) | ✅ Unchanged from `001`/`002` |
| Cached data limited to the logged-in user and wiped at logout | ✅ ADR003 |
| Transport encrypted | ✅ Supabase over HTTPS |
| Permissions requested only when needed | ✅ Only notifications, asked once when first opening a group, with an explanation (ADR011) |
| Votes stay private | ✅ Votes can't be read directly; the app only gets the user's own votes, the progress and the final counts (ADR009) |
| Keys of external services | ✅ `TMDB_TOKEN` is an Edge Function secret; the FCM key is stored at Expo (ADR010, ADR011) |
| Notification addresses | ✅ Not readable through the app's API; removed at logout. ⚠️ Accepted: after logging out offline, only once the app is opened online (ADR011, R-15) |

## 7. Guideline compliance

| Guideline | Status |
| --- | --- |
| Course lesson 7 (secure storage, silent refresh, logout revoke, offline handling, app links later) | Covered by ADR002/ADR003; app links prepared by the fixed scheme (ADR004), implemented in a later work item. |
| Course requirement 4 (native feature, described in the README) | ADR011: push notifications, testable with one phone and a browser. |
| Course requirement 3 (develop + test with agents) | ADR006 gives the testing agent an executable test suite. |
| Course E2E requirement (browser tool such as Cypress, confirmed with the teacher) | ADR008: Cypress against the web build. |
| ADF development agent: in-code documentation for every method with logic, referencing the story ID | **Adopted** (developer decision, 2026-11-29): JSDoc on every function/component with logic, explaining what and why, with the `Story_###` reference (or `REF-###` for convention-driven refactors). Replaces the earlier minimal-comment convention. |
| Project conventions (`.adf/project-context.md`) | Followed. |

## 8. Risks and unresolved technical questions

| ID | Risk / question | Mitigation |
| --- | --- | --- |
| R-1 | Supabase session larger than SecureStore's per-value limit | Chunked adapter (ADR002), unit-tested with large values. |
| R-2 | Expo Go may not support SDK 58 at some point (Expo Go tracks the latest SDK) | Development can switch to an EAS development build; APK builds are unaffected. |
| R-3 | supabase-js on React Native may need a URL polyfill depending on the Hermes/RN version | Verify on device during development; add `react-native-url-polyfill` only if Auth/URL errors appear. |
| R-4 | `EXPO_PUBLIC_*` values missing in cloud builds | Configure EAS environment variables before the first build (ADR004). |
| R-5 | Grain overlay could block touches or dim text | `pointerEvents: 'none'`, tuned opacity, checked on device (ADR005). |
| R-6 | The ADF development agent requires doc comments with story IDs on every method with logic, while the project so far kept comments minimal | Resolved: the developer chose to follow ADF; JSDoc with story IDs is now the convention. |
| R-7 | Package name is permanent once installed | Resolved: `be.ucll.movienight` confirmed by the developer (ADR004). |
| R-8 | ~~Removing Cypress and the web build removes the only existing automated test~~ | Obsolete: both are kept (ADR008). |
| R-9 | Web login token in `localStorage` can be read by injected scripts (XSS), and by scripts of any other GitHub Pages project on `seppedb.github.io`, because browsers share storage per domain | No third-party scripts, no `dangerouslySetInnerHTML` with user data, React escaping; no untrusted scripts on the account's other Pages sites; accepted (NFR-SEC-003). |
| R-10 | E2E against the real Supabase project can be flaky (network, auth rate limits) and leave test data behind | Two dedicated accounts, `cy.session` to limit logins, `E2E ` name prefix with cleanup before each run. |
| R-11 | New native features break the web build unnoticed | Platform-file rule (ADR008 §2); development and review check the web (C-7); Cypress run before each work item ends. |
| R-12 | ~~E2E runs without the `/movie-night` base path~~ Solved in Story_012: E2E uses the built app with the base path. GitHub Pages itself is not tested | Manual smoke test of the deployed site after merging to `main`. |
| R-13 | Sending from the database with `pg_net` is not a documented Expo or Supabase recipe | Try it first in the notification story, with one real phone. Fallback: database webhook with an Edge Function (ADR011). |
| R-14 | Notifications can't be tested in Expo Go or with Cypress | Android build or emulator with Google Play services, plus manual checks; the database side is testable separately. |
| R-15 | A phone that logged out offline still gets notifications for a while | Removed as soon as the app opens online; the message only contains the group's name (ADR011). |
| R-16 | The evaluator's phone blocks notifications or has no internet | The README names the permission and the steps; the group page always shows that voting has started. |
| R-17 | Swiping competes with scrolling or Android's back gesture | Only reacts to horizontal movement, card stays away from the screen edge, buttons always available; checked on the S24. Fallback: gesture-handler (ADR012). |
| R-18 | The group page depends on stories of `native-foundation` that aren't built yet (cache, offline state, web login) | Story-writer orders them: web login before the E2E tests, offline stories before or together with the night screens. |
