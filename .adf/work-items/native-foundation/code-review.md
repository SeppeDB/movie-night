# Code Review — native-foundation

- **Reviewer:** code-reviewer agent (ADF Core)
- **Date:** 2026-12-01
- **Scope:** Story_001 … Story_004 (combined catch-up review). Later stories are reviewed separately.
- **Commits:** `f9a6085` (Story_001 + Story_002, base `9052005`), `764261f` (Story_003), `07c3d5e` (Story_004)
- **Inputs:** `development-summary.md`, `stories.md`, `story-execution-tracker.md`, `analysis.md`, `.adf/project-context.md`, `architecture.md` §7, ADR001, ADR002, ADR004, ADR005, ADR006
- **Method:** static review of the diffs and current files. No builds or tests were run (testing agent's job); verification results quoted below come from the development summary.

Convention checks applied to code written in these stories: JSDoc with `Story_###` on every function/component with logic; `StyleSheet.create` at the bottom of the file, inline styles only for runtime values; login tokens only in secure storage.

---

## Story_001 — Use the existing features in the Android app

**Files reviewed:** `src/services/api.ts`, `app/login.tsx`, `app/(app)/(tabs)/_layout.tsx`, `app/(app)/group/[id].tsx`, `src/components/AppBar.tsx`, `src/components/BottomSheet.tsx`, `src/components/Dialog.tsx`, `src/components/primitives/Menu.tsx`, `src/components/primitives/Toast.tsx`, `jest.setup.ts`, `package.json`, `tsconfig.json`, `__tests__/screens/login.test.tsx`, `src/components/safeArea.test.tsx`

**Positive signals**
- Browser-only `window.localStorage` check removed from the Supabase client; native options per ADR002 (`detectSessionInUrl: false`).
- Edge-to-edge handling is consistent: insets are applied only as inline runtime values; static styles stay in `StyleSheet.create` at the bottom (the old static `paddingBottom` was correctly removed from `BottomSheet`).
- ADR006 test setup in place (`jest-expo`, RNTL, setup file for the safe-area mock); `safeArea.test.tsx` checks real inset values instead of snapshots.
- TA-1 (screen tests in `__tests__/` because `app/` files become routes) is a sound, documented deviation from ADR006.

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-01 | Non-blocking | `src/components/Dialog.tsx:18`; `app/login.tsx:14`; `app/(app)/group/[id].tsx:37` | Components changed in Story_001 (edge-to-edge modal flags, inset padding) have no JSDoc with a `Story_###` reference, unlike `AppBar`, `BottomSheet`, `Menu`, `Toast` and `TabsLayout` which got one. | Add a short JSDoc noting the Story_001 / AC5 safe-area change on each. |
| R-02 | Non-blocking | `app/login.tsx:118` | `styles.container.paddingVertical: spacing.xl` is now always overridden by the inline `paddingTop`/`paddingBottom` (line 57). Dead style that suggests a different padding than the one rendered. | Remove `paddingVertical` from the static style. |
| R-03 | Non-blocking | `__tests__/screens/login.test.tsx` | Only the login screen has an automated test; the Story_001 "Authorization" scenario (non-owner sees only Invite and Leave in ⋮) relies on a device check only. Acceptable for this story (AC scope is device-verified, M-1 … M-10 passed). | Consider a component test for the group ⋮ menu items per role when the group page is next touched (e.g. Story_005). |
| R-04 | Non-blocking | `app.json:41` | `experiments.baseUrl: "/movie-night"` and the `web` block remain; web-only, harmless on Android. | Already planned for removal in Story_009; no action now. |

**AC coverage:** AC1 bundle + smoke test + M-1; AC2–AC4 device checks M-2 … M-7 (passed); AC5 `safeArea.test.tsx` + M-8/M-10 (passed); AC6 verified by the developer. All covered.

**Recommendation: pass-with-notes**

---

## Story_002 — Stay logged in after closing the app

**Files reviewed:** `src/services/secureSessionStorage.ts`, `src/services/secureSessionStorage.test.ts`, `src/services/api.ts`, `src/services/authService.ts`, `src/services/authService.test.ts`, `src/state/useAuthStore.ts`, `app.json`, `package.json`

**Positive signals**
- Security constraint met: the session is stored only through `expo-secure-store`; no `AsyncStorage` or `localStorage` anywhere in `src/` or `app/`.
- Chunking adapter is small and well documented; URL-encoding before chunking makes the byte limit provable, and the test checks it with multi-byte names.
- Write order is safe for shrinking values: new chunks → new count → delete leftovers.
- Unit tests cover every ADR002 scenario (below/above chunk size, stale chunks, remove, missing chunk) and the AppState start/stop behaviour.
- Sign-in logic stays behind `authService` / `useAuthStore` (AC5).

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-05 | **Blocking** | `src/services/authService.ts:40-43` (used by `src/state/useAuthStore.ts:40`) | **AC4 is likely not met as worded.** `getCurrentUser()` uses `supabase.auth.getSession()`, which returns the stored session without asking the server while the access token is still valid. If the session is ended elsewhere (M-13), the app keeps showing the Groups tab until the access token expires (default up to 1 hour) and the next refresh fails; only then does Supabase emit the logout event. "When the app opens, the login screen is shown" therefore does not hold, and M-13 as written ("bring the app to the foreground → login screen") will most likely fail. | Either (a) validate the restored session with the server on start and when the app returns to the foreground (e.g. `supabase.auth.getUser()`; on an auth error — not a network error, to keep Story_007 offline start working — call `signOut({ scope: 'local' })`), with a unit test for both branches; or (b) agree with the product owner that rejection is detected at the next token renewal (≤ access-token lifetime) and update AC4 / M-13 accordingly. |
| R-06 | Non-blocking | `src/services/secureSessionStorage.ts:90-94`; `src/state/useAuthStore.ts:40` | Read failures are not handled: `SecureStore.getItemAsync` can throw on Android when the Keystore key is invalidated (e.g. after a backup restore), and `decodeURIComponent` throws on a corrupted value. The error propagates through `getSession()` into `init()`, whose `getCurrentUser().then(...)` has no `catch`, so `isInitialized` may never become `true` (app stuck before the login screen). | In `getItem`, catch read/decode errors and return `null` (optionally remove the broken chunks); add a `.catch` in `init()` that sets `user: null, isInitialized: true`. Add one unit test for a throwing `getItemAsync`. |
| R-07 | Non-blocking | `src/services/secureSessionStorage.ts:104-107` | Writes are not atomic: if the app is killed during a token refresh while overwriting a value with the same chunk count, old and new chunks can mix. The result is unparsable JSON, which Supabase treats as no session (user must log in again) — an acceptable fallback, but undocumented. | Document this in the `setItem` JSDoc (or write to a new key generation and switch the count last). Low priority. |
| R-08 | Non-blocking | `story-execution-tracker.md` line 2 | Story_002 is marked **Done** while device checks M-11 … M-13 are still pending (development summary). M-13 is the evidence for AC4 (see R-05). | Keep Done only after the testing step records M-11 … M-13, or note "device checks pending" in the tracker. |

**AC coverage:** AC1 code path present, M-11 pending; AC2 refresh watcher tested, M-12 pending; AC3 covered by unit tests; AC4 not reliably met (R-05); AC5 met.

**Recommendation: rework-required** (R-05; R-06 recommended in the same change)

---

## Story_003 — Recognise Movie Night on the phone

**Files reviewed:** `app.json`, `package.json`, `assets/icon.png`, `assets/adaptive-icon.png`, `assets/splash-icon.png`, `__tests__/config/appIdentity.test.ts`

**Positive signals**
- Identity exactly per ADR004: name, slug `movie-night`, scheme `movienight`, package `be.ucll.movienight`, adaptive background `#0B0B0C`.
- The previous adaptive icon bug (dark icon on a white layer) is fixed with a transparent foreground; the mark is visibly centred with generous safe-zone padding (checked visually).
- Splash via the `expo-splash-screen` config plugin on the dark background (AC3); dependency installed with `npx expo install`.
- Config test goes beyond the required name/package/scheme/slug check (PNG size, alpha channel, splash colour); helpers have JSDoc.

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-09 | Non-blocking | `__tests__/config/appIdentity.test.ts:43-44` | The "transparent" check reads only the PNG colour type (6 = RGBA). That proves an alpha channel exists, not that the background is transparent; a regenerated icon with an opaque RGBA background would still pass. | Rename the assertion to "has an alpha channel", or check that a corner pixel is fully transparent (would need a PNG decoder; optional). |
| R-10 | Non-blocking | `app/_layout.tsx:17` | `useFonts` result is ignored, so the native splash can hide before Fraunces/DM Sans are loaded and the first frame may briefly show system fonts. Pre-existing behaviour, but now visible right after the new splash (AC3 "dark splash instead of white" is still met because the root background is dark). | Optional: keep the splash with `SplashScreen.preventAutoHideAsync()` and hide it once fonts and auth init are ready. Can be picked up later. |

**AC coverage:** all four ACs are configuration-level and verified through the temporary prebuild output and `appIdentity.test.ts`; the device checks M-14 … M-16 are correctly deferred to the first APK (Story_010) because Expo Go shows its own identity.

**Recommendation: pass-with-notes**

---

## Story_004 — See the familiar film-grain look

**Files reviewed:** `src/components/GrainOverlay.tsx`, `src/components/GrainOverlay.test.tsx`, `app/_layout.tsx`, `assets/grain.png`, `assets/grain@2x.png`, `assets/grain@3x.png`

**Positive signals**
- Matches ADR005: one tiled `Image` (`resizeMode="repeat"`), absolute full-screen, `pointerEvents: 'none'`, opacity 0.07 (inside the 0.06–0.08 range), rendered once in the root layout after `<Slot />`.
- Density variants keep the grain fine on high-DPI screens; greyscale keeps the files small.
- Hidden from TalkBack (`accessible={false}`, `importantForAccessibility="no-hide-descendants"`) — a good extra beyond the ACs.
- JSDoc explains what and why with Story_004 / ADR005 reference; `StyleSheet.create` at the bottom; no inline styles.
- Tests cover the required "renders and does not take touches" scenario plus opacity bounds and accessibility.

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-11 | Non-blocking | `app/_layout.tsx:13` | `RootLayout` was changed in Story_004 (overlay wrapper) but has no JSDoc; it is the one place that explains why the overlay sits after `<Slot />` and why modals are not covered. | Add a short JSDoc referencing Story_004 / ADR005. |
| R-12 | Non-blocking | `src/components/GrainOverlay.test.tsx` | Tests check the component in isolation; nothing guards that the root layout keeps rendering it above the screens (AC1 "every screen"). | Optional: a small root-layout test asserting `grain-overlay` is rendered (with `Slot`/fonts mocked). Device check M-17 covers it for now. |

**AC coverage:** AC1 overlay in root layout + test + M-17 (pending); AC2 `pointerEvents: 'none'` + test + M-18 (pending); AC3 opacity cap test + M-19 (pending).

**Recommendation: pass-with-notes** (device checks M-17 … M-19 still to be recorded by the testing step)

---

## Overall summary

| Story | Blocking | Non-blocking | Recommendation |
| --- | ---: | ---: | --- |
| Story_001 | 0 | 4 | pass-with-notes |
| Story_002 | 1 | 3 | **rework-required** |
| Story_003 | 0 | 2 | pass-with-notes |
| Story_004 | 0 | 2 | pass-with-notes |

**Overall recommendation: rework-required** — limited to Story_002 R-05 (detecting a server-rejected session on start/foreground, AC4), or an agreed AC4/M-13 clarification. R-06 is recommended alongside it because it touches the same startup path. All other findings are non-blocking and can be handled opportunistically. The security constraint (tokens only in secure storage) is met; no use of AsyncStorage or browser storage remains.

**Next action:** development agent addresses R-05 (and ideally R-06), adds the related unit tests, updates `development-summary.md`; then hand over to the testing agent for `npm test`, `npx tsc --noEmit` and device checks M-11 … M-13 and M-17 … M-19.
