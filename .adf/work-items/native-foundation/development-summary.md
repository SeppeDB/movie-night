# Development Summary — native-foundation

## Story_001 — Use the existing features in the Android app

- **Status:** implementation complete; device checks M-1 … M-10 passed on the Samsung Galaxy S24 in Expo Go (reported by the developer, 2026-11-29).
- **Date:** 2026-11-29
- **ADRs followed:** ADR001 (native Expo app), ADR006 (Jest + jest-expo + React Native Testing Library)

### What changed and why

| Area | Change | Reason |
| --- | --- | --- |
| Supabase client | Removed the browser check and `window.localStorage`; native auth options (`persistSession: false`, `autoRefreshToken: true`, `detectSessionInUrl: false`); JSDoc with Story_001 reference | On React Native `window` exists but `localStorage` does not, so the old check picked a non-existent browser storage. Persisting the session is Story_002. |
| Test setup | Added `jest`, `jest-expo`, `@testing-library/react-native`, `react-test-renderer` (pinned to `19.3.0` to match React) and `@types/jest`; `npm test` script; Jest config with the `jest-expo` preset | ADR006: an executable automated test suite for the development and testing agents. |
| TypeScript | `tsconfig.json`: `"types": ["jest"]` | TypeScript 6 no longer loads `@types/*` packages automatically; test files need the Jest globals. |
| Smoke tests | New login-screen tests | Story_001 test scenario "a smoke component test renders the login screen". |

Existing screens, components and services needed no changes: the Android bundle compiles all of them (see verification). The browser-only invite share in the group page is only run when "Share invite" is tapped and is replaced in Story_005.

### Changed files

**Configuration**
- `package.json` (dev dependencies, `test` script, `jest` config)
- `package-lock.json`
- `tsconfig.json`

**Services**
- `src/services/api.ts`

**Tests**
- `__tests__/screens/login.test.tsx` (new)

### Traceability

| Acceptance criterion | Covered by |
| --- | --- |
| AC1 login screen shown without errors on Android | Android bundle compiles (`expo export --platform android`); `login.test.tsx` "renders the login form natively"; device check M-1 |
| AC2 log in shows groups | Device check M-2 (needs the real Supabase backend) |
| AC3 existing group actions behave as today | Device checks M-3 … M-6 |
| AC4 change display name | Device check M-7 |
| AC5 widths 360/384/412, no horizontal scroll, 48 dp targets, nothing under the system bars | Device checks M-8, M-10; `safeArea.test.tsx` |
| AC6 `npm test` and `npx tsc --noEmit` pass | Verification below |

### Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npm test` | Pass — 2 suites, 7 tests (after the safe-area fix) |
| `npx expo export --platform android` | Pass — 1292 modules bundled into the Android (Hermes) bundle, no errors |

### Manual verification (Samsung Galaxy S24, Expo Go)

Run `npx expo start`, scan the QR code with Expo Go.

| ID | Step | Expected |
| --- | --- | --- |
| M-1 | Open the app | Login screen, no red error screen |
| M-2 | Log in with the demo account | Groups tab with the demo groups |
| M-3 | "+" → Start a group, then Join with a code | Group created / joined, group page opens |
| M-4 | Open a group | Members, owner crown, "you" marker |
| M-5 | ⋮ as owner: Rename, Invite friends (sheet opens; don't share yet), Make a new code, Make owner, Remove member | Each works with its dialog/toast |
| M-6 | ⋮ as member: Leave; as owner: Delete | Group leaves the list |
| M-7 | Profile: change display name, Save | Name saved, toast shown |
| M-8 | Scroll every screen | No horizontal scrolling or cut-off text; buttons easy to tap |
| M-9 | Wrong password; invalid invite code | Existing error messages |

### Fix after device check: content under the status and navigation bars

- **Found by:** developer on the Samsung Galaxy S24 (Expo Go): the app bar overlapped the status bar and the tab bar overlapped Android's navigation bar (AC5).
- **Cause:** Android draws apps edge-to-edge (behind both system bars); the web version never needed safe-area handling, so no screen used the insets from `react-native-safe-area-context`.
- **Change:** the runtime safe-area insets are applied where UI touches a screen edge:

| Where | Change |
| --- | --- |
| `AppBar` | Extends under the status bar and pads its content by the top inset |
| Tab bar (`(tabs)/_layout.tsx`) | Pads by the bottom inset, above the navigation bar |
| Login screen | Pads top and bottom by the insets |
| `BottomSheet`, `Dialog`, `Menu` | Modals draw edge-to-edge (`statusBarTranslucent`, `navigationBarTranslucent`) so the backdrop covers the system bars; the sheet pads its content by the bottom inset; the ⋮ menu is offset by the top inset to stay below the app bar |
| Group page | Content and toast keep clear of the navigation bar (no tab bar on that screen) |
| `Toast` | New optional `bottomInset` prop |

- **Files:** `src/components/AppBar.tsx`, `src/components/BottomSheet.tsx`, `src/components/Dialog.tsx`, `src/components/primitives/Menu.tsx`, `src/components/primitives/Toast.tsx`, `app/(app)/(tabs)/_layout.tsx`, `app/login.tsx`, `app/(app)/group/[id].tsx`.
- **Tests:** `src/components/safeArea.test.tsx` (new) checks the app bar, bottom sheet and toast against phone-like insets (top 40, bottom 24). `jest.setup.ts` (new) registers the library's Jest mock for safe areas; `package.json` Jest config adds it as setup file.
- **Verification:** `npx tsc --noEmit` pass; `npm test` pass (2 suites, 7 tests); Android bundle pass.
- **Extra device check M-10:** on every screen, nothing sits under the status bar or the navigation bar; open a bottom sheet, a dialog and the ⋮ menu: backdrop covers the whole screen, sheet buttons are above the navigation bar, the menu drops right below the app bar.

### Technical assumptions

- **TA-1:** Screen tests live in `__tests__/screens/` instead of next to the screen files (ADR006 says "next to the code"). Expo Router turns every file inside `app/` into a route, so a test file there would become a broken screen. Tests for code outside `app/` will live next to that code. No functional impact.
- **TA-2:** `react-test-renderer` is pinned to exactly `19.3.0`; npm otherwise selects 19.3.1, which requires React 19.3.1 and breaks installation. No functional impact.

### Known gaps / risks

- Session is in memory only until Story_002: closing the app logs the user out (expected for this story).
- R-3 (possible URL polyfill need for supabase-js on React Native) can only be confirmed on the device (M-2).
- Testing Library 14 renders asynchronously; tests must `await render(...)` and `await fireEvent...`.

---

## Story_002 — Stay logged in after closing the app

- **Status:** implementation complete; device checks M-11, M-13 and M-13b passed on the phone (Galaxy S24, release APK, 2026-12-23); M-12 (a few days unused) passed (reported by the developer, 2026-12-31).
- **Date:** 2026-11-29
- **ADRs followed:** ADR002 (session in secure storage, foreground refresh)

### What changed and why

| Area | Change | Reason |
| --- | --- | --- |
| Secure session storage | New `secureSessionStorage` adapter on `expo-secure-store` (Android Keystore). Values are URL-encoded and stored as numbered chunks of at most 1800 characters plus a chunk count; leftover chunks of a previous longer value are removed; a missing chunk reads as "no session" | BR-SESSION-002, NFR-SEC-001. A Supabase session is often larger than one secure-storage value (2048-byte limit on Android). URL-encoding makes every character one byte, so names with accents or non-Latin letters cannot push a chunk over the byte limit. |
| Supabase client | `storage: secureSessionStorage`, `persistSession: true` | BR-SESSION-001: the login survives app restarts until logout. |
| Token renewal | New `watchAppStateForTokenRefresh()` in `authService`: starts Supabase auto-refresh when the app is active (also immediately if it already is), stops it in the background | ADR002; Supabase's recommended React Native setup; renewal resumes when the app returns. |
| Auth store | `init()` also starts the refresh watcher and returns one cleanup for both listeners | Sign-in logic stays in `authService` / `useAuthStore` (AC5, C-5). A session rejected by the server arrives as a logout event, setting the user to `null`, which returns the app to the login screen (AC4). |
| Dependency | `expo-secure-store` `~58.0.3` (installed with `npx expo install`; Expo added its config plugin to `app.json`) | ADR002 |

### Changed files

**Configuration**
- `package.json`, `package-lock.json` (`expo-secure-store`)
- `app.json` (`expo-secure-store` config plugin, added by Expo)

**Services**
- `src/services/secureSessionStorage.ts` (new)
- `src/services/api.ts`
- `src/services/authService.ts`

**State**
- `src/state/useAuthStore.ts`

**Tests**
- `src/services/secureSessionStorage.test.ts` (new, 8 tests)
- `src/services/authService.test.ts` (new, 4 tests)

### Traceability

| Acceptance criterion | Covered by |
| --- | --- |
| AC1 close and reopen → still logged in | `api.ts` persistence; device check M-11 |
| AC2 still logged in after several days | No time-based expiry on the phone; foreground refresh renews on return (`authService.test.ts`); device check M-12 (re-check after a few days) |
| AC3 stored only in secure storage, also when larger than one value | `secureSessionStorage.test.ts`: large values split into chunks ≤ 1800 chars, non-Latin names within 2048 bytes |
| AC4 rejected login → login screen | Supabase emits a logout event → `onAuthChange` sets user `null` → auth guard redirects; device check M-13 |
| AC5 sign-in only through `authService` / `useAuthStore` | Refresh watcher lives in `authService`; screens unchanged |

### Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npm test` | Pass — 4 suites, 19 tests |
| `npx expo export --platform android` | Pass — 1295 modules |

### Manual verification (Samsung Galaxy S24, Expo Go)

| ID | Step | Expected |
| --- | --- | --- |
| M-11 | Log in, swipe the app away from recent apps (fully close), open it again | Groups tab, no login screen |
| M-12 | Leave the app unused for a few days, then open it | Still logged in — **Passed** (reported by the developer, 2026-12-31) |
| M-13 | While logged in on the phone, end the session elsewhere (Supabase dashboard → Authentication → Users → the user → sign out / or log out the same account via the API), then bring the app to the foreground | The app returns to the login screen |

In Expo Go, "fully close" means swiping Expo Go away. Reopening the project from Expo Go's recent list counts as an app restart.

### Technical assumptions

- **TA-3:** Chunk size 1800 characters after URL-encoding (each character one byte), leaving margin below Android's 2048-byte warning threshold. No functional impact.
- **TA-4:** Token renewal is paused while the app is in the background; on return it resumes and renews an expired access token with the stored refresh token. No functional impact (the user stays logged in, BR-SESSION-001).

### Known gaps / risks

- Clearing cached data when the session is rejected or on logout follows in Story_007 / Story_008 (no cache exists yet).
- M-12 needs real elapsed time; it can be re-checked later and recorded by the testing step.

---

## Story_003 — Recognise Movie Night on the phone

- **Status:** implementation complete; launcher and splash checks M-14 … M-16 passed with the installed APK (2026-12-23).
- **Date:** 2026-12-01
- **ADRs followed:** ADR004 (app identity)

### What changed and why

| Area | Change | Reason |
| --- | --- | --- |
| App identity (`app.json`) | `slug: movie-night`, `scheme: movienight`, `android.package: be.ucll.movienight` (name "Movie Night" and dark interface style were already set) | ADR004; BR-APP-002. The scheme prepares future OAuth and email-verification links (C-5). |
| Launcher icon | `assets/icon.png` (1024 × 1024): the serif "M." with yellow dot on `#0B0B0C` | Replaces the web icon reference. |
| Adaptive icon | `assets/adaptive-icon.png`: the "M." on a **transparent** layer, background colour `#0B0B0C` | Previously the full dark icon sat on a **white** background layer, which Android shows as a dark square inside a white shape. The mark spans 43 % of the width; its farthest corner is ~265 px from the centre, inside Android's ~338 px safe-zone circle, so round and squircle masks don't cut it (measured when generated). |
| Splash screen | `expo-splash-screen` config plugin: `assets/splash-icon.png` (mark only), `imageWidth: 180`, background `#0B0B0C` | AC3: dark Movie Night splash instead of a white screen. |
| Dependency | `expo-splash-screen ~58.0.15` (via `npx expo install`) | ADR004 |

The `web` section (favicon in `public/icons/`) is left untouched; the website is removed in Story_009.

### Changed files

**Configuration**
- `app.json`
- `package.json`, `package-lock.json` (`expo-splash-screen`)

**Assets** (new)
- `assets/icon.png`
- `assets/adaptive-icon.png`
- `assets/splash-icon.png`

**Tests**
- `__tests__/config/appIdentity.test.ts` (new, 5 tests)

### Traceability

| Acceptance criterion | Covered by |
| --- | --- |
| AC1 listed as "Movie Night" with its icon | Generated native project: `app_name` = "Movie Night", launcher mipmaps present; `appIdentity.test.ts`; device check M-14 (APK) |
| AC2 "M." fully visible under round/squircle masks | Safe-zone measurement at generation (round-mask preview checked); device check M-15 (APK) |
| AC3 dark splash instead of white | Generated `splashscreen_background` = `#0B0B0C`; `appIdentity.test.ts`; device check M-16 (APK) |
| AC4 "Movie Night" in Settings → Apps | Generated `app_name`; device check M-14 (APK) |

### Verification

| Check | Result |
| --- | --- |
| `npx expo config --type public` | Pass — config resolves with all plugins |
| `npx expo prebuild --platform android --no-install` (temporary, `android/` deleted afterwards, `package.json` unchanged) | `app_name` "Movie Night"; `applicationId`/`namespace` `be.ucll.movienight`; `movienight://` intent filter; launcher mipmaps for all densities and `mipmap-anydpi-v26` adaptive icon; `iconBackground` and `splashscreen_background` `#0B0B0C` |
| `npx tsc --noEmit` | Pass |
| `npm test` | Pass — 5 suites, 24 tests |
| `npx expo export --platform android` | Pass — 1295 modules |

### Manual verification (installed APK, after Story_010)

| ID | Step | Expected |
| --- | --- | --- |
| M-14 | Look at the home screen, app drawer and Settings → Apps | "Movie Night" with the "M." icon — **Passed** (reported by the developer, 2026-12-23) |
| M-15 | Use a launcher / icon shape with round icons | The whole "M." and dot are visible — **Passed** (reported by the developer, 2026-12-23) |
| M-16 | Cold-start the app | Dark splash with the "M." mark, no white flash — **Passed** (reported by the developer, 2026-12-23) |

### Technical assumptions

- **TA-5:** Splash image width 180 dp on the dark background (Expo's recommended range is roughly 150–200 dp). Visual only.
- **TA-6:** The launcher icon mark spans ~62 % of the icon width; adaptive foreground ~46 %; splash mark ~86 % of its image. Visual only, tuned to match the previous web icon.

---

## Story_004 — See the familiar film-grain look

- **Status:** implementation complete; device checks M-17 … M-19 passed (2026-12-23).
- **Date:** 2026-12-01
- **ADRs followed:** ADR005 (film grain as a tiled image overlay)

### What changed and why

| Area | Change | Reason |
| --- | --- | --- |
| Grain texture | `assets/grain.png` (160 px), `grain@2x.png` (320 px), `grain@3x.png` (480 px): greyscale noise with independent pixels, so the tile repeats without visible seams | Recreates the website's 160 px SVG noise tile (DEC-008). Density variants keep the grain as fine as on the web; Android picks the matching one (the S24 uses @3x). Greyscale keeps the files small (26 / 103 / 231 KB). |
| `GrainOverlay` component | Full-screen `Image` with `resizeMode="repeat"`, `opacity: 0.07` (same as the website), `pointerEvents: 'none'`, hidden from screen readers | AC1–AC3: visible texture, taps pass through, text stays readable; decorative only, so not announced by TalkBack. |
| Root layout | `GrainOverlay` rendered once above all screens | One overlay for the whole app (ADR005). Sheets, dialogs and menus open in their own window and stay uncovered, as on the website. |

The website's CSS grain in `app/+html.tsx` still exists until the website is removed in Story_009.

### Fix (2026-12-23) — overlay blocked all taps on Android

- **Found:** installing the release APK on a phone; no button on the login screen responded (AC2 not met, the case M-18 checks for).
- **Cause:** `pointerEvents: "none"` was set on the `Image`. React Native on Android only honours it on a `View`, so the overlay received every tap. The unit test only checked that the style was present.
- **Change:** `GrainOverlay` wraps the `Image` in a full-screen `View` with `pointerEvents: "none"`; the test now requires it to be on a `View`.
- **Verified:** `npm test` (56 tests) and `npx tsc --noEmit` pass. Release build on an Android emulator: "Log in" with empty fields shows the validation message, and "Create an account" opens the sign-up form. M-17 to M-19 passed on the phone (Galaxy S24, release APK, 2026-12-23).

### Changed files

**Screens**
- `app/_layout.tsx`

**Components**
- `src/components/GrainOverlay.tsx` (new)

**Assets** (new)
- `assets/grain.png`, `assets/grain@2x.png`, `assets/grain@3x.png`

**Tests**
- `src/components/GrainOverlay.test.tsx` (new, 4 tests)

### Traceability

| Acceptance criterion | Covered by |
| --- | --- |
| AC1 subtle grain visible on every screen | Overlay in the root layout, tiled full-screen (`GrainOverlay.test.tsx`); device check M-17 |
| AC2 every tap reaches the element underneath | `pointerEvents: 'none'` (`GrainOverlay.test.tsx`); device check M-18 |
| AC3 text as readable as without grain | Opacity 0.07, same as the website (`GrainOverlay.test.tsx` caps it at 0.08); device check M-19 |

### Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npm test` | Pass — 6 suites, 28 tests |
| `npx expo export --platform android` | Pass — 1297 modules; `grain.png` bundled with 3 density variations |

### Manual verification (Samsung Galaxy S24, Expo Go)

| ID | Step | Expected |
| --- | --- | --- |
| M-17 | Open Groups, Profile, a group page and the login screen | A faint grain over the dark background on each, similar to the website |
| M-18 | On the Groups tab, tap a group row, the "+" button and both tabs; in a group, tap ⋮ and the back arrow | Every tap works as before |
| M-19 | Read the headings, member names and small muted text | Readable, no noticeable dimming |

### Technical assumptions

- **TA-7:** Texture made with Pillow's Gaussian noise (σ 64 around mid-grey) rather than the SVG `feTurbulence` filter; at 7 % opacity the two look alike. Visual only.

---

## Rework after code review (Story_001 – Story_004)

- **Date:** 2026-12-01
- **Source:** `code-review.md` (combined review of Story_001–004): overall *rework-required* because of blocking finding R-05.

| Finding | Story | Severity | Resolution |
| --- | --- | --- | --- |
| R-05 | 002 | Blocking | **Fixed.** `getCurrentUser()` no longer trusts the stored session alone: when one exists, `confirmSessionWithServer()` calls `supabase.auth.getUser()`. Accepted → keep; server not reachable (`isAuthRetryableFetchError`, i.e. offline) → keep the stored login so offline start keeps working; rejected → `signOut({ scope: 'local' })`, which emits a logout event and returns the app to the login screen. The same check runs whenever the app returns to the foreground (`watchAppStateForTokenRefresh` → `revalidateStoredLogin`, which swallows unexpected errors because it runs in the background). AC4 is now met at app start and on return, without waiting for the access token to expire. |
| R-06 | 002 | Non-blocking | **Fixed.** `secureSessionStorage.getItem` returns `null` when reading or decoding fails (Keystore error, corrupted value); `useAuthStore.init` catches a failed restore and still finishes starting up, logged out. |
| R-07 | 002 | Non-blocking | **Documented** in the JSDoc of `setItem`: writes are not atomic; a value mixed by a crash mid-write is discarded, worst case the user logs in again. |
| R-08 | 002 | Non-blocking | **Addressed:** Story_002 was set back to *Doing* for the rework; device evidence M-11 … M-13 remains pending and is tracked for the testing step. |
| R-01 | 001 | Non-blocking | **Fixed.** JSDoc with Story_001 reference added to `Dialog`, `LoginScreen`, `GroupScreen`. |
| R-02 | 001 | Non-blocking | **Fixed.** Removed the overridden `paddingVertical` from the login container style. |
| R-11 | 004 | Non-blocking | **Fixed.** JSDoc on `RootLayout` (Story_002, Story_004, ADR005). |
| R-09 | 003 | Non-blocking | **Fixed** by renaming the test to what it checks ("foreground with an alpha channel"); real transparency is verified by the safe-zone measurement at generation. |
| R-04 | 001 | Non-blocking | **Deferred to Story_009** (removing the web settings is that story's scope). |
| R-03 | 001 | Non-blocking | **Accepted, not changed:** the non-owner menu remains covered by device check M-5. |
| R-10 | 003 | Non-blocking | **Accepted, not changed:** fonts are not gated behind the splash; a short font swap on first start is acceptable for now. |
| R-12 | 004 | Non-blocking | **Accepted, not changed:** overlay presence in the root layout is covered by device check M-17. |

### Changed files

**Services**
- `src/services/authService.ts` (R-05)
- `src/services/secureSessionStorage.ts` (R-06, R-07)

**State**
- `src/state/useAuthStore.ts` (R-06)

**Screens / components**
- `app/login.tsx` (R-01, R-02)
- `app/(app)/group/[id].tsx` (R-01)
- `app/_layout.tsx` (R-11)
- `src/components/Dialog.tsx` (R-01)

**Tests**
- `src/services/authService.test.ts` (+8 tests: start with no / accepted / rejected / unreachable login, foreground re-check)
- `src/services/secureSessionStorage.test.ts` (+2 tests: Keystore failure, corrupted value)
- `src/state/useAuthStore.test.ts` (new, 2 tests: restore succeeds / fails)
- `__tests__/config/appIdentity.test.ts` (R-09 rename)

### Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npm test` | Pass — 7 suites, 40 tests |
| `npx expo export --platform android` | Pass — 1297 modules |

### Updated device check

| ID | Step | Expected |
| --- | --- | --- |
| M-13 (updated) | While logged in on the phone, run in the Supabase SQL Editor: `delete from auth.sessions where user_id = (select id from auth.users where email = '<account>');`. Then send the app to the background and bring it back (or fully close and reopen it), with internet | The login screen appears right away (no waiting for the access token to expire) |
| M-13b | Same, but with airplane mode on when bringing the app back | Still logged in (offline start is not treated as a rejected login) |

---

## REF-001 — Extract reusable UI into components (convention)

- **Type:** refactor, no behaviour change. Not a user story: required by the project convention added on 2026-12-01 ("reusable UI parts live in their own component", `.adf/project-context.md` → Development conventions). Done before Story_005 because Stories 005–007 change the same screens.
- **Date:** 2026-12-01
- **Status:** implementation complete; reviewed and tested; visual check M-20 passed (2026-12-23).

### What changed

| Reusable part | Was repeated in | Now |
| --- | --- | --- |
| Poster headline with yellow full stop and yellow rule | login, Groups, group page | `src/components/PosterTitle.tsx` (`lines`, `size: display \| title`) |
| Centred loading spinner | Groups, group page | `src/components/LoadingState.tsx` |
| Error message with optional "Try again" | Groups (with retry), group page (without) | `src/components/ErrorState.tsx` |
| Empty message (italic serif title + muted text) | Groups; starter `EmptyState` primitive was unused and centred | `src/components/primitives/EmptyState.tsx` restyled to the poster look and used |
| List with separator lines | Group list, member list, both sheet option lists | `src/components/List.tsx` |
| List row (leading, title + accessory, subtitle, trailing; tappable only with an action) | Group rows, member rows | `src/components/ListRow.tsx` (`size: large \| regular`) |
| Toast show/auto-hide timing | Profile, group page | `src/hooks/useToast.ts` |

Screens now compose these parts; their own styles only keep one-off layout. Spacing is unchanged (the login headline keeps its extra 16 dp below the rule through a container style).

### Changed files

**Screens**
- `app/login.tsx`
- `app/(app)/(tabs)/index.tsx`
- `app/(app)/(tabs)/profile.tsx`
- `app/(app)/group/[id].tsx`

**Components / hooks** (new unless noted)
- `src/components/PosterTitle.tsx`
- `src/components/LoadingState.tsx`
- `src/components/ErrorState.tsx`
- `src/components/List.tsx`
- `src/components/ListRow.tsx`
- `src/components/primitives/EmptyState.tsx` (restyled)
- `src/hooks/useToast.ts`

**Tests** (new)
- `src/components/PosterTitle.test.tsx` (3)
- `src/components/states.test.tsx` (LoadingState, ErrorState, EmptyState: 4)
- `src/components/ListRow.test.tsx` (3)
- `src/hooks/useToast.test.ts` (2)

**ADF**
- `.adf/project-context.md` (context refresh: new conventions — reusable components, short UI copy, icons over labels, prefer the simpler solution, simple README; stale lines about the grain, tests and deploy corrected; open gaps updated)

### Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npm test` | Pass — 11 suites, 52 tests (all earlier tests unchanged and passing) |
| `npx expo export --platform android` | Pass — 1304 modules |

### Manual verification

| ID | Step | Expected |
| --- | --- | --- |
| M-20 | Compare login, Groups (with groups, empty, and after pulling the connection for the error), Profile (save a name → toast) and a group page (members, crown, "you", chevrons, member sheet, rename → toast) with before | Looks and behaves exactly as before — **Passed** (reported by the developer, 2026-12-23) |

### Technical assumptions

- **TA-8:** `LoadingState`, `ErrorState` and `EmptyState` tests share one file (`states.test.tsx`) because each is a few lines; every component still has its own tests.
- **TA-9:** The group page's error keeps no retry button (unchanged behaviour); `ErrorState` only shows "Try again" when a retry action is passed.

### REF-001 — Review resolutions

Source: `code-review.md` → "REF-001 — Extract reusable UI into components": *pass-with-notes*, 0 blocking, 9 non-blocking.

| Finding | Resolution |
| --- | --- |
| R-13 group rows now announced as buttons | **Noted:** intentional small accessibility improvement — tappable `ListRow`s get `accessibilityRole="button"` (member rows only when tappable, as before). |
| R-14 word joiner in login/Groups headlines | **Noted:** invisible; only the text content differs. |
| R-15 page/content wrapper repeated in 3 screens | **Fixed:** new `src/components/PageContent.tsx` (`bottomSpace` for the "+" button clearance and the navigation-bar inset); Groups, Profile and group page use it; the content width rule now lives in one place. |
| R-16 member-count text duplicated | **Fixed:** `memberCountLabel()` in `src/utils/format.ts`, used on Groups and the group page. |
| R-17 redundant font ternary in `ListRow` | **Fixed:** `font={titleFont}`. |
| R-18 `group-title` testID on the wrapper | **Noted** for later tests (the ID is on the `PosterTitle` container). |
| R-19 two tests checked less than their names | **Fixed:** `PosterTitle` test also asserts the second line and that the full stop is only on the last line; `LoadingState` test checks the large accent spinner (new optional `testID` on the `Spinner` primitive). |
| R-20 only login has a screen test | **Noted:** M-20 stays mandatory; a Groups screen test can follow with Story_006/007. |
| R-21 JSDoc convention mentioned `Story_###` only | **Fixed** in `.adf/project-context.md` and `.adf/architecture/architecture.md` §7: "or `REF-###` for convention-driven refactors". |

Extra files: `src/components/PageContent.tsx` (+ test, 2), `src/utils/format.ts` (+ test, 2), `src/components/primitives/Spinner.tsx` (optional `testID`).

Verification after resolutions: `npx tsc --noEmit` pass; `npm test` pass — 13 suites, 56 tests; Android bundle pass.

## Story_011 — Log in and stay logged in in the browser

- **Status:** implementation complete; automated checks passed; M-21 (web) and M-22 (phone) passed (reported by the developer, 2026-12-23). Logging in on the deployed website and installing the PWA from it passed (reported by the developer, 2026-12-23).
- **Date:** 2026-12-23
- **ADRs followed:** ADR002, ADR005, ADR008 §2–4

### What changed and why

| Area | Change | Reason |
| --- | --- | --- |
| Session storage | New web variant with the same interface, on the browser's `localStorage` | `expo-secure-store` has no web version, so the browser could not keep a login. |
| HTML template | CSS film grain removed; the dark background stays | `GrainOverlay` already draws the grain on the web, so it was shown twice. |
| Supabase client | Documentation only | It described the Android app only. |

No screen, store or other service needed a change.

### Changed files

**Services**
- `src/services/secureSessionStorage.web.ts` (new)
- `src/services/api.ts` (JSDoc)

**App**
- `app/+html.tsx`

**Tests**
- `src/services/secureSessionStorage.web.test.ts` (new, 6 tests)

### Traceability

| Acceptance criterion | Covered by |
| --- | --- |
| 1 — Log in in the browser | Browser check; M-21 |
| 2 — Still logged in after a refresh or reopening | Unit tests; browser check (refresh); M-21 (reopening) |
| 3 — Logging out removes the login | Unit test; browser check: storage empty, server logout called, login screen after a refresh |
| 4 — Subtle grain, everything clickable | Browser check: one grain layer that lets clicks through; M-21 |
| 5 — Web export works, Android unchanged | Both exports pass; the Android storage file and its tests are unchanged; M-22 |

### Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npm test` | Pass — 14 suites, 61 tests |
| `npx expo export --platform web` | Pass |
| `npx expo export --platform android` | Pass |
| Web export in a browser at 384 × 832, with an imitated Supabase on the developer's computer | Pass — wrong password shows the error; log in, refresh, open Profile, log out, refresh |

The service worker did not register in the built-in test browser. Its code is unchanged and the file is served correctly; M-21 confirms it in a normal browser.

### Manual verification

| ID | Step | Expected |
| --- | --- | --- |
| M-21 | `npx expo start --web`: log in with a real account, refresh, close and reopen the browser, open a group, log out | Still logged in until logging out; the grain is as subtle as on the phone; everything can be clicked |
| M-22 | Open the app on the phone (Expo Go) | Still logged in; logging out and in works as before |

After merging to `main`, also check on the deployed website that the app can still be installed.

### Technical assumptions

- **TA-10:** when the browser blocks storage, the user is treated as logged out, as on Android when secure storage fails.

### Story_011 — Review resolutions

Source: `code-review.md` → Story_011: *pass-with-notes*, 0 blocking, 3 non-blocking.

| Finding | Resolution |
| --- | --- |
| R-22 login fails when the browser can't store it | **Documented and tested:** the behaviour stays (the same as on Android) and is described in the JSDoc, with a new test. No friendlier message, because this is rare. |
| R-23 storage is shared with other Pages sites of the account | **Fixed:** added to risk R-9 in `architecture.md`. |
| R-24 outdated lines in the project context | **Fixed** in `.adf/project-context.md`. |

Verification after resolutions: `npx tsc --noEmit` pass; `npm test` pass — 14 suites, 62 tests. No change in how the app behaves.

## Test resolutions (2026-12-23)

Source: `test-results.md`, 0 blocking and 4 low-severity defects.

| Defect | Resolution |
| --- | --- |
| D-1 text fields are 45 px high | **Fixed:** `InputField` is at least 48 dp high (Story_001 AC5). |
| D-2 technical error when Groups can't reach the server | **Deferred** to Story_006/007 (offline). |
| D-3 Enter doesn't log in | **Fixed:** new `onSubmit` on `InputField`, used by the password field on the login screen. Ignored while a request is still running. |
| D-4 the "+" sheet changes its content while closing | **Fixed:** the Groups screen keeps the content until the sheet is opened again. |

**Changed files:** `src/components/primitives/InputField.tsx`, `app/login.tsx`, `app/(app)/(tabs)/index.tsx`; tests: `src/components/primitives/InputField.test.tsx` (new), `__tests__/screens/groups.test.tsx` (new), `__tests__/screens/login.test.tsx`.

**Verification:** `npx tsc --noEmit` pass; `npm test` pass — 16 suites, 69 tests; web export pass; browser check at 384 × 832 with an imitated Supabase: fields are 48 px high, Enter logs in, and the sheet keeps its content while closing.

| ID | Step | Expected |
| --- | --- | --- |
| M-23 | On the phone: log in with the confirm key of the keyboard; open the "+" sheet and close it | You are logged in; the sheet slides away without changing — **Passed** (reported by the developer, 2026-12-23) |

## Story_012 — Test the main flows in a browser with one command

- **Status:** implementation complete; all tests pass against an imitated Supabase and, with the two test accounts, against the real one (M-24, reported by the developer, 2026-12-23).
- **Date:** 2026-12-23
- **ADRs followed:** ADR008 §6, with one change (see below)

### What changed and why

| Area | Change | Reason |
| --- | --- | --- |
| Command | `npm run e2e` builds the web app, serves it, runs Cypress and stops the server | One command (AC1) |
| Tests | `auth`, `groups` and `profile` specs replace the outdated `login.cy.ts` | NFR-TEST-001 |
| Login details | Read from the git-ignored `cypress.env.json`; `cypress.env.example.json` shows the keys; a clear message when they are missing | No passwords in the repository (AC4) |
| Test data | Groups start with `E2E ` and are removed before and after the group tests; the profile test logs in fresh and restores the name (after a failure: see *Test resolutions* below) | AC2, AC3 |
| App | `testID`s on the tabs and the group menu items | The tests need fixed names to find them |

### Deviation from ADR008

The ADR chose the dev server. It gave server errors and ran out of memory after about two minutes, because it renders every page again for each visit. The tests now use the built web app, served with the already installed Vite. This is also closer to the deployed website, including its `/movie-night` path (risk R-12). ADR008 has a note about it.

### Changed files

**Tests**
- `cypress/e2e/auth.cy.ts`, `cypress/e2e/groups.cy.ts`, `cypress/e2e/profile.cy.ts` (new); `cypress/e2e/login.cy.ts` (removed)
- `cypress/support/commands.ts`, `cypress/support/testData.ts` (new), `cypress/support/e2e.ts`, `cypress/tsconfig.json`

**Configuration**
- `cypress.config.mjs` (replaces `cypress.config.js`), `cypress.env.example.json` (new), `.gitignore`, `package.json`, `package-lock.json`

**App**
- `src/components/TabButton.tsx`, `src/components/primitives/Menu.tsx`, `app/(app)/(tabs)/_layout.tsx`, `app/(app)/group/[id].tsx`

**Documentation**
- `README.md`, `.adf/project-context.md`, `.adf/architecture/architecture.md`, `.adf/architecture/ADR008-universal-app-web-and-cypress-e2e.md`

### Traceability

| Acceptance criterion | Covered by |
| --- | --- |
| 1 — One command, all tests pass | `npm run e2e` with an imitated Supabase; M-24 with the real project |
| 2 — No `E2E ` groups left, leftovers removed | Run started with a leftover group that both accounts were in: gone afterwards |
| 3 — Original name restored | Run started with a leftover test name: restored afterwards |
| 4 — No passwords in the repository | `cypress.env.json` is git-ignored; the example file has empty values |
| 5 — Both tabs covered | `groups.cy.ts`, `profile.cy.ts` |

### Verification

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` | Pass |
| `npm test` | Pass — 16 suites, 69 tests |
| `npm run e2e` with an imitated Supabase, twice in a row | Pass — 3 specs, 8 tests, about 45 seconds; the server stops afterwards |
| Broken on purpose (log out does nothing) | The run fails on the logout test |
| Empty login details | The run fails with an explanation |

### Manual verification

| ID | Step | Expected |
| --- | --- | --- |
| M-24 | Fill in `cypress.env.json` with two new test accounts and run `npm run e2e` | All 8 tests pass; the accounts have no `E2E ` groups left and the owner account still has its own name — **Passed** (reported by the developer, 2026-12-23) |

### Technical assumptions

- **TA-11:** `start-server-and-test` 3 is used, because version 2 can't stop the server on Windows 11 (`wmic` was removed). npm warns that Node 23 isn't supported by it and other packages; it works, and the README asks for Node 24.
- **TA-12:** the display name of the owner test account is at most 34 characters, so that ` [E2E]` fits after it.

### Story_012 — Review resolutions

Source: `code-review.md` → Story_012: *pass-with-notes*, 0 blocking, 7 non-blocking.

| Finding | Resolution |
| --- | --- |
| R-25 the Groups tab check also passed on the group page | **Fixed:** the test first checks that the group page is gone. Proved by breaking the back button on purpose: the test now fails. |
| R-26 the tests could run on an old build | **Fixed:** `npm run e2e` finishes the build before it starts the server. With another server still open it stops with "Port 4173 is already in use". |
| R-27 an earlier "Name saved" message could count for the next save | **Fixed:** the test waits until the message is gone. |
| R-28 " E2E" in an account's own name was removed | **Fixed:** the suffix is now ` [E2E]` and is only removed at the end of the name. |
| R-29 `{}` in a password | **Fixed:** typed as normal text. |
| R-30 README on test accounts | **Fixed.** |
| R-31 outdated architecture texts | **Fixed** in `architecture.md` and `C4-2-containers.drawio`. |

Verification after resolutions, with an imitated Supabase: all 8 tests pass, starting with a leftover group and name, an account called "Owner E2E" and a password with `{}`. `npx tsc --noEmit` (app and Cypress) and `npm test` (16 suites, 69 tests) pass. The run with the real test accounts passed as well (M-25).

| ID | Step | Expected |
| --- | --- | --- |
| M-25 | Run `npm run e2e` again after the review fixes | All 8 tests pass — **Passed** (reported by the developer, 2026-12-23) |

### Story_012 — Test resolutions

Source: `test-results.md`, defect D-5 and one missing test.

| Finding | Resolution |
| --- | --- |
| D-5 the cleanup fails when the last test of a spec fails | **Fixed.** Cause: Cypress remembers the error of a failed test until the next test starts, and until then its commands don't wait. Reproduced with a small spec without any code of the app. The cleanup is now the last test of `groups.cy.ts` and `profile.cy.ts` instead of an `after` hook. New specs that make test data (Story_013 and the movie nights) should do the same. |
| The name for other members (`profiles` table) was not tested | **Added:** the profile test opens a group and checks the name in the member list. |

Verification with an imitated Supabase: 10 of 10 pass (8 tests and 2 cleanups). With two mistakes put in on purpose (joining sends a wrong code; the name is not saved for other members), three tests fail as they should, and no `E2E ` group or ` [E2E]` name is left. `npx tsc --noEmit` (app and Cypress) and `npm test` (16 suites, 69 tests) pass.

| ID | Step | Expected |
| --- | --- | --- |
| M-26 | Run `npm run e2e` again with the real test accounts | All 10 pass — **Passed** (reported by the developer, 2026-12-23) |

## Story_006, Story_007 and Story_008 — Working offline

- **Status:** implementation complete; M-98 to M-105 passed (reported by the developer, 2026-12-29), except opening the app after more than an hour offline, which wasn't confirmed separately. Review findings and D-20 fixed; M-106 and M-107 go with the next Android build.
- **Date:** 2026-12-29

### What changed

| Part | Change |
| --- | --- |
| `@react-native-community/netinfo`, `@react-native-async-storage/async-storage` (new packages) | Whether the phone has internet; keeping data on the phone (ADR003) |
| `connection.ts` / `.web.ts`, `useConnectivityStore.ts`, `OfflineBanner.tsx` (new) | `isOnline` and the banner, which is part of the app bar and also on the login screen |
| `requireConnection.ts`, `whenOnline.ts` (new) | Stop an action that needs internet, with a message |
| `errors.ts` | Tells a lost connection (`ConnectionError`) and a refusal by the server (`RefusedError`) apart |
| `cache.ts`, `useCachedData.ts` (new) | Save what was loaded, and show it when the server can't be reached. Used by the Groups tab, the group page and the movie night |
| `storedSession.ts` (new), `authService.ts`, `useAuthStore.ts` | Opening the app offline, logging out offline, and removing the saved data |
| `api.ts` | Every request to the server fails after 15 seconds (D-12), and is not repeated by itself |
| `usePushRegistration.ts` | Also runs when the connection returns, so after logging out offline (Story_025, AC2) |

### Acceptance criteria

| AC | Covered by |
| --- | --- |
| Story_006, 1 and 2 — Banner | `OfflineBanner.test.tsx`, `connection.test.ts`, `offline.cy.ts`; M-98 |
| Story_006, 3 — Actions say that they need a connection | `requireConnection.test.ts` (all 21 actions), `groups.test.tsx`, `group.test.tsx`, `offline.cy.ts`; M-99 |
| Story_006, 4 — Connection drops during an action | `authService.test.ts`, `api.test.ts`; M-101 |
| Story_006, 5 and Story_008, 2 — Log out offline | `authService.test.ts`, `offline.cy.ts`; M-102 |
| Story_007, 1 and 2 — Groups and profile offline, also after a restart | `useCachedData.test.ts`, `authService.test.ts`, `offline.cy.ts`; M-98, M-100 |
| Story_007, 3 — Group that was never opened | `useCachedData.test.ts`; M-99 |
| Story_007, 4 — Latest data when the connection returns | `useCachedData.test.ts`; M-98 |
| Story_007, 5 and Story_008, 3 — Only your own data | `cache.test.ts`, `useCachedData.test.ts`, `useAuthStore.test.ts`; M-103 |
| Story_008, 1 and 4 — Log out online | `authService.test.ts`, `auth.cy.ts` |
| Story_008, 5 — Nothing left in the browser | `offline.cy.ts` |

### Choices

- Buttons that need internet stay normal and give a message when tapped, instead of being greyed out. A grey button doesn't say why, and a screen reader skips the reason too.
- Saving and reading the data is done in one hook instead of in each service (ADR003 said services). That way the page can show the old data and the error together when the phone is online but the server isn't reached.
- The profile isn't saved separately: it is part of the stored login.
- Logging out removes the saved data of every account on the phone, not only of the current one.
- On the web, the app uses the browser's own online/offline signal. NetInfo would check the root of `github.io`, which isn't this app.
- The app now opens right away with the stored login and checks it with the server in the background. Before, it waited for that check. A login that was ended elsewhere can therefore show the app for a moment before the login screen appears (changes the resolution of R-05).
- The name is changed in the profile first and then in the login. When the second part fails, the other members already see the new name and the user still sees the old one, until they save the new name again. So AC4 of Story_006 isn't fully met here (accepted, R-80).
- After logging out offline, the login stays valid on the server until it expires (ADR002).

### Verification

`npx tsc --noEmit` (app and Cypress) and `npm test` (45 suites, 384 tests) pass. Fourteen mistakes made on purpose were noticed. All 42 browser tests pass with the imitated Supabase, 3 of them new (`offline.cy.ts`).

| ID | Step | Expected |
| --- | --- | --- |
| M-98 | Open Groups, a group and Settings online. Turn on airplane mode and look at them again; then turn it off | Banner; the same groups, members, films and name; then the banner disappears — **Passed** (reported by the developer, 2026-12-29) |
| M-99 | In airplane mode: tap "+", Suggest a film, ⋮ → Rename group, save a new name, and open a group that was never opened | Each says that you're offline; the group shows a message with "Try again" — **Passed** (reported by the developer, 2026-12-29) |
| M-100 | In airplane mode, close the app completely and open it. Do this again after more than an hour offline | Still logged in, with the groups and the banner — **Passed** (reported by the developer, 2026-12-29) The part after more than an hour offline wasn't confirmed separately |
| M-101 | Connect to Wi-Fi without internet, for example a hotspot with mobile data off | The banner appears; the app doesn't hang — **Passed** (reported by the developer, 2026-12-29) |
| M-102 | Log out in airplane mode, close and open the app | Login screen; logging in says that you're offline — **Passed** (reported by the developer, 2026-12-29) |
| M-103 | Then log in online with another account and turn on airplane mode | Only the groups of that account — **Passed** (reported by the developer, 2026-12-29) |
| M-104 | Log out in airplane mode, turn it off with the app open, and send a test notification | Nothing arrives (Story_025, AC2) — **Passed** (reported by the developer, 2026-12-29) |
| M-105 | Run `npm run e2e` with the real test accounts | All 42 pass — **Passed** (reported by the developer, 2026-12-29) |

### Story_006 to Story_008 — Review resolutions

Source: `code-review.md`: *pass-with-notes*, no blocking findings.

| Finding | Resolution |
| --- | --- |
| R-77 request without a login | **Fixed**: `requireConnection` stops when there is no login. Test added. |
| R-78 blocked for up to a minute after a long time offline | **Fixed**: the app doesn't renew or check the login while offline, and does both when the connection returns. Test added. When the app is opened offline after more than an hour, up to a minute of waiting can remain, because Supabase itself then tries to renew the login. The saved groups stay visible. |
| R-79 logged in again after "Save name" and "Log out" | **Fixed**: logging out isn't possible while the name is being saved. Test added. |
| R-80 the name is changed in two steps | **Accepted** by the developer as a known limit. A real fix needs a database trigger. |
| R-81 saved groups only after 15 seconds on a bad connection | **Fixed**: they appear after 2 seconds without an answer. Test added. Logging out can still take 15 seconds or more there, with a spinner. |
| R-82 (a) Wi-Fi or a VPN that Android wrongly calls offline | **Accepted** by the developer as a known limit. |
| R-82 (b) banner at the start | **Fixed**: the type "unknown" counts as online. Test added. |
| R-83 saved data stays when the app finds no login | **Fixed**. Test added. |
| R-84 no test for the banner on the login screen | **Added**. |

Verification: `npx tsc --noEmit` (app and Cypress) and `npm test` (45 suites, 390 tests) pass. Eight mistakes made on purpose in the changed parts were noticed.

| ID | Step | Expected |
| --- | --- | --- |
| M-106 | With the next Android build: leave the app open in airplane mode for more than an hour, then turn airplane mode off | The groups load again within a few seconds, without "Something went wrong" |

### Story_006 to Story_008 — Test resolutions

Source: `test-results.md`: *pass with notes*, two rare defects of low severity.

| Point | Resolution |
| --- | --- |
| D-19 a late check of the old login logs out the new one | **Accepted** by the developer as a known limit: Supabase's library also does this itself. The user logs in once more. |
| D-20 "too many requests" logs the user out | **Fixed** for the check of the login: only a real refusal (401, 403 or an ended login) logs out. Tests added. Supabase's library can still do it when it renews an expired login. |
| Saved groups hidden while the database is unavailable | **Fixed**: this now counts as a lost connection. Test added. |

Verification: `npx tsc --noEmit` and `npm test` (45 suites, 392 tests) pass. Four mistakes made on purpose in the changed parts were noticed. The browser tests were not repeated here after these two fixes.

| ID | Step | Expected |
| --- | --- | --- |
| M-108 | Run `npm run e2e` again with the real test accounts | All 42 pass — **Passed** (reported by the developer, 2026-12-29) |

## Story_005 — Share a group invite through my phone's apps

- **Status:** implementation complete; M-109 and M-110 passed (reported by the developer, 2026-12-29); review findings fixed; M-111 passed as part of M-113.
- **Date:** 2026-12-29
- **ADRs followed:** ADR007 (React Native Share API), ADR008 (browser)

### What changed

| Area | Change |
| --- | --- |
| `src/utils/format.ts` | New `inviteMessage(groupName, inviteCode)`: the one place that builds the text. |
| `app/(app)/group/[id].tsx` | **Share invite** shares only that text. The website link (`window.location`) and copying to the clipboard are gone. |

### Acceptance criteria

| AC | How | Checked by |
| --- | --- | --- |
| 1 Share sheet with the text | `Share.share({ message })` | Unit, screen and browser test; M-109 |
| 2 Cancel changes nothing | The invite sheet stays open | Screen tests; M-109 |
| 3 Sharing fails | Message `Invite code: ABC234`; the sheet closes so the message is visible | Screen test |
| 4 New code | The text is built when tapping, from the current code | Screen test; M-110 |
| 5 Browser without sharing | Same message as AC3 | Screen and browser test |

### Choices

- **The invite sheet also stays open after sharing.** Before, it closed. Android reports every share as sent, also a cancelled one, so the app can't tell the two apart.
- Sharing also works offline: it needs nothing from the database.

### Verification

`npx tsc --noEmit` and `npm test` (45 suites, 398 tests) pass. All 43 browser tests pass against an imitated Supabase. Four mistakes made on purpose were noticed.

### Manual verification

| ID | Step | Expected |
| --- | --- | --- |
| M-109 | On the phone: group → ⋮ → Invite friends → Share invite. Cancel, then share again to WhatsApp or Messages | After cancelling, the invite sheet is still open. The message is `Join "<group name>" on Movie Night with code <code>`, without a link — **Passed** (reported by the developer, 2026-12-29) |
| M-110 | As the owner: Make a new code, then Share invite | The message has the new code — **Passed** (reported by the developer, 2026-12-29) |
| M-111 | Run `npm run e2e` with the real test accounts | All 43 pass |

### Story_005 — Review resolutions

| Finding | Resolution |
| --- | --- |
| R-85 sharing the old code while a new one is being made | **Fixed**: Share invite does nothing until the new code is there. Test added. |
| R-86 a double tap in a browser looks like a failure | **Fixed**: the refusal of a second share (`InvalidStateError`) is ignored. Test added. Not tried with a real browser's share dialog. |

Verification: `npx tsc --noEmit`, `npm test` (45 suites, 400 tests) and all 43 browser tests (imitated Supabase) pass. Two mistakes made on purpose in the fixes were noticed.

## Story_029 — Use the app with a screen reader

- **Status:** implementation complete; review findings R-88 and R-89 fixed; M-113 passed (reported by the developer, 2026-12-29); M-112 goes with the device test run.
- **Date:** 2026-12-29
- **Scope:** labels and contrast only (DEC-030).

### What was missing and is fixed

| Where | Problem | Fix |
| --- | --- | --- |
| `StyledButton` | A busy button had no name: the spinner replaces the text | The text is also the label, and `aria-busy` says it is busy |
| `TabButton` | In the browser, nothing said which tab is selected: React Native Web ignores `accessibilityState` | `aria-selected`, which works on both |
| `LoadingState`, start of the app | A spinner without a name | "Loading" |
| Errors under a field, error screens, messages on the login and group page | Not passed on by themselves | New `AnnouncedText`, with the same role and live region as the toast |
| Sheets, dialogs, menu | The dimmed part to tap on had a label but no role; in the browser a sheet or dialog had no name | Role button; the title is the name |
| Titles | Not marked as headings; a title of two lines was read as two texts | Role header; the lines are read as one |
| Icons and initials | Could be read as unknown signs or loose letters | Skipped by screen readers |
| Invite code | Read as a word | Read letter by letter on Android; in the browser a screen reader may ignore this (R-90) |
| Owner's crown | A label without a role | Role image |

### Contrast

Every text colour on the page, sheet and raised backgrounds, and dark text on yellow: at least 4.7:1. Only "Leave group" and "Delete group" in the menu had 4.2:1, while being pressed; the pressed colour is now darker (5.4:1). `theme.test.ts` checks the combinations.

Not text, so not part of this: the thin lines of input fields and outlined buttons have about 1.4:1. The labels and texts say what they are.

### Verification

`npx tsc --noEmit` and `npm test` (46 suites, 426 tests) pass. All 46 browser tests pass against an imitated Supabase, of which 3 are new: `accessibility.cy.ts` goes through the screens and checks that every control has a name. It leaves out two invisible elements that React Native Web adds to an open sheet. Eight mistakes made on purpose were noticed, one of them after making its test stricter. Screenshots of four screens show no visible difference.

### Manual verification

| ID | Step | Expected |
| --- | --- | --- |
| M-112 | Device test run, with TalkBack on: go over the Groups tab, a group, its menu, Invite friends and Settings; log in once without a password | Every button has a clear name, the tabs say which one is selected, the code is read letter by letter, and the error is read by itself. Also tap "+" in airplane mode: the message is read by itself (R-87) |
| M-113 | Run `npm run e2e` with the real test accounts | All 47 pass (also covers M-111) — **Passed** (reported by the developer, 2026-12-29) |

### Story_029 — Review resolutions

| Finding | Resolution |
| --- | --- |
| R-87 Android may not read a new error by itself | **Closed**: on the phone, TalkBack reads the login error and the offline message by itself (reported by the developer, 2026-12-31). |
| R-88 the row of a film that is being added doesn't say it is busy | **Fixed** with `isBusy` on `FilmRow` and `ListRow`. Test added. |
| R-89 the group menu has no name in the browser | **Fixed**: "Menu". Checked in `accessibility.cy.ts`. |
| R-90 letter-by-letter label of the invite code in the browser | **Accepted** by the developer; the text above now says so. |
| Screens that the browser test didn't open | **Added**: member sheet, search results, a dialog and the voting screen. |

Verification: `npx tsc --noEmit`, `npm test` (46 suites, 427 tests) and all 47 browser tests (imitated Supabase) pass. A mistake made on purpose in R-88 was noticed. The browser test first closed a sheet with Escape, which React Native Web ignores until the sheet has finished sliding in; it now taps beside the sheet.

## Story_010 — Install the app from the README

- **Status:** README done (2026-12-31); the final APK follows after the device test run.

| README | Change |
| --- | --- |
| Try it | Installing the APK comes first, then the web version and the demo login |
| Screens | Shorter, with a separate list of what only the owner can do |
| Features | Replaces the roadmap: only what the app does |
| How it was built | New: where to find the ADF agents and documents |
| Project structure | Updated |

## REF-002 — Calmer group page

- **Status:** implementation complete; M-114 passed (reported by the developer, 2026-12-31); review findings fixed; M-115 passed (reported by the developer, 2026-12-31).
- **Date:** 2026-12-31
- **Type:** change of layout, asked for by the developer after trying the final build. Not a user story; no change in the database or the rules.

| Problem | Change |
| --- | --- |
| **Suggest a film** and **Start voting** were below all films, so a long list pushed them away | They are above the films, as **Vote**, **End voting** and **New night** already were |
| The members were below the films as well | They have their own page, `group/[id]/members.tsx`. The number of members under the group's name opens it (new `MembersButton`) |

### Choices

- Not in the ⋮ menu: people don't easily find it there, and the owner manages members from the list.
- A page instead of a sheet: a long list can scroll, and the sheet with owner options opens on top of it.
- The member page uses the same saved data as the group page, so it also works offline.

### Verification

`npx tsc --noEmit` and `npm test` (47 suites, 435 tests) pass. All 47 browser tests pass against an imitated Supabase. Five mistakes made on purpose were noticed. Screenshots at 360 px wide checked; after the last browser run only the space around the number of members became 8 px smaller.

### Manual verification

| ID | Step | Expected |
| --- | --- | --- |
| M-114 | Open a group with several films; open the members, manage one as the owner, and go back | Buttons above the films; the number of members is right after going back — **Passed** (reported by the developer, 2026-12-31) |
| M-115 | Run `npm run e2e` with the real test accounts | All 47 pass — **Passed** (reported by the developer, 2026-12-31) |

### REF-002 — Review resolutions

| Finding | Resolution |
| --- | --- |
| R-91 no test for Cancel while a member is being removed | **Fixed**: test added. |
| R-92 the members stay out of date after a refusal | **Fixed**: the list is always loaded again. Test extended. |

Verification: `npx tsc --noEmit`, `npm test` (47 suites, 436 tests) and all 47 browser tests (imitated Supabase) pass. Two mistakes made on purpose were noticed.

Afterwards, the developer saw `act(...)` messages while running `npm test`: 170 in four test files, most of them older than REF-002. Those tests reset the login or connection while the page was still open. They now close the page first. All 436 tests pass without messages; only test files changed.

On the developer's request, the space below the number of members is 24 px smaller (`MembersButton`). The tap area is still 48 px high. All 436 unit tests and 47 browser tests (imitated Supabase) pass again.

### D-21 — Poster hidden from screen readers

`FilmPoster` has `aria-hidden`, so TalkBack no longer says "unlabeled" at a poster; see `test-results.md`.

| ID | Step | Expected |
| --- | --- | --- |
| M-116 | With TalkBack on, go over the winner, the other films and a film on the voting page | The titles are read, and nothing is called "unlabeled" — **Passed** (reported by the developer, 2026-12-31) |
