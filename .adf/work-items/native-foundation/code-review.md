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

---

## REF-001 — Extract reusable UI into components

**Type:** refactor (no user story, no intended behaviour change), convention of 2026-12-01. Reviewed on 2026-12-01 against the uncommitted working tree (`git diff` of the screens; new files read directly).

**Files reviewed:** `app/login.tsx`, `app/(app)/(tabs)/index.tsx`, `app/(app)/(tabs)/profile.tsx`, `app/(app)/group/[id].tsx`, `src/components/PosterTitle.tsx`, `src/components/LoadingState.tsx`, `src/components/ErrorState.tsx`, `src/components/List.tsx`, `src/components/ListRow.tsx`, `src/components/primitives/EmptyState.tsx`, `src/hooks/useToast.ts`, `src/components/PosterTitle.test.tsx`, `src/components/states.test.tsx`, `src/components/ListRow.test.tsx`, `src/hooks/useToast.test.ts`, `.adf/project-context.md`

**Positive signals**
- Old vs new compared style by style: headline sizes (72/88 display, 44/54 title), rule (48×3, `marginTop: spacing.lg`; login keeps its extra `spacing.md` below via `paddingBottom`), group row padding (`spacing.md + 4`), member row (`minHeight: 56`, `paddingVertical: spacing.sm`), title 26/32 serif, list top border, pressed background, empty-state italic serif + muted text, spinner padding — all identical.
- Behaviour preserved: test IDs (`group-*`, `member-*`, `owner-crown`, `group-title`) kept; member rows tappable only for an owner on other members (`disabled` + `accessibilityRole` exactly as before); "you" label and chevron stay separate row children through a fragment, so the row `gap` is unchanged; Groups keeps "Try again", the group page still has none (TA-9); toast timing (2.5 s, replace restarts timer, cleared on unmount) moved unchanged into `useToast`.
- Sensible cuts: each part is one file with a small API; reusable logic in a hook; one-off layout (profile header, invite code) stays in the screen. No reusable UI pattern remains inline in the four screens apart from the layout container noted in R-15.
- Layering (architecture §4.1) respected: the new components and the hook import only primitives and the theme, no services or stores.
- Conventions: JSDoc with `REF-001` on every new component, the hook and the touched screens; `StyleSheet.create` at the bottom; only runtime inline styles remain (`insets.bottom`). `ErrorState` needs no stylesheet.
- Each new component/hook has focused tests (rendering, tappable vs. plain row, retry vs. no retry, word joiner, timer restart).

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-13 | Non-blocking | `src/components/ListRow.tsx:45` | Small behaviour change: group rows on the Groups tab now get `accessibilityRole="button"` (before: no role). It is an accessibility improvement, but it contradicts "no behaviour change" and is not mentioned in the summary. | Keep it, and note it in the REF-001 summary (TalkBack now announces group rows as buttons). |
| R-14 | Non-blocking | `src/components/PosterTitle.tsx:34-36` | The word joiner is now also added to the login and Groups headlines ("Night⁠.", "groups⁠."). Invisible and harmless, but the text content changes; a future `getByText('Night.')` would fail. | No change needed; mention it in the summary or the JSDoc of `PosterTitle`. |
| R-15 | Non-blocking | `app/(app)/(tabs)/index.tsx:166-172`, `app/(app)/(tabs)/profile.tsx:93-100`, `app/(app)/group/[id].tsx:351-358` | The page wrapper (`page: { flex: 1 }` + centred `content` with `maxWidth`, `gap: spacing.xl + 8`, `paddingBottom`) is repeated in all three app screens. This is repeated layout, which the new convention aims to remove. | Optional: extract a small `PageContent` component (or a `content` option on `Screen`) in a later change; not required for REF-001. |
| R-16 | Non-blocking | `app/(app)/(tabs)/index.tsx:107`, `app/(app)/group/[id].tsx:247` | "N member(s)" pluralisation is duplicated in two screens (logic, not UI). | Optional: a tiny `formatMemberCount(n)` helper in `src/utils` when Stories 005–007 touch these lines. |
| R-17 | Non-blocking | `src/components/ListRow.tsx:53` | `font={titleFont === 'display' ? 'display' : 'body'}` is equivalent to `font={titleFont}`. | Simplify (prefer-simpler convention). |
| R-18 | Non-blocking | `app/(app)/group/[id].tsx:243` | `testID="group-title"` moved from the `Text` to the wrapping `View` of `PosterTitle`. `toHaveTextContent` still works, but `getByTestId('group-title').props.children` or style checks on it would not. No current test depends on it. | None now; keep in mind when writing group-page tests in Story_005+. |
| R-19 | Non-blocking | `src/components/PosterTitle.test.tsx:7-13`, `src/components/states.test.tsx:8-12` | Some tests are thinner than their names: the PosterTitle test "puts every line on its own line" never checks the second line (`groups`); the LoadingState test only checks the test ID, not the spinner. | Add `getByText(/groups/)` and an `ActivityIndicator`/spinner check (one line each). |
| R-20 | Non-blocking | `__tests__/screens/` | Only the login screen has a screen test, so "no behaviour change" on Groups, Profile and the group page rests on component tests plus manual check M-20. | Keep M-20 mandatory before Story_005; optionally add a Groups screen test (loading → list / empty / error with retry) since Stories 005–007 change these screens. |
| R-21 | Non-blocking | `.adf/project-context.md` (Development conventions, JSDoc line) and `.adf/architecture/architecture.md` §7 | Both still say JSDoc carries a `Story_###` reference; REF-001 code uses `REF-001`. | Add "or `REF-###` for refactors" to the convention text. |

**Behaviour / visual check:** no blocking differences found in spacing, text, test IDs, tappable rows, retry, toast timing, crown, "you" label or chevrons. Only R-13 and R-14 are (minor, invisible) changes. Visual confirmation M-20 is still pending.

**Recommendation: pass-with-notes** (0 blocking, 9 non-blocking; M-20 to be recorded by the testing step)

**Next action:** optionally apply the one-line fixes R-17 and R-19 and note R-13/R-14 in the development summary; then hand REF-001 to the testing agent for `npm test`, `npx tsc --noEmit` and M-20 before starting Story_005.

---

## Story_011 — Log in and stay logged in in the browser

Reviewed on 2026-12-23 against the uncommitted working tree (`git diff` and the two new files).

**Files reviewed:** `src/services/secureSessionStorage.web.ts`, `src/services/secureSessionStorage.web.test.ts`, `src/services/api.ts`, `app/+html.tsx`; for context `src/services/secureSessionStorage.ts`, `src/services/authService.ts`, `src/state/useAuthStore.ts`, `src/components/GrainOverlay.tsx`, `app/_layout.tsx`, `app/login.tsx`, `public/sw.js` and the installed `@supabase/auth-js` 2.118.0

**Positive signals**
- Matches ADR008 §2–3: a platform file with the same adapter (`getItem`, `setItem`, `removeItem`), one client configuration, and no platform checks in screens or stores.
- Safe start: without a `window` the adapter does nothing, and a blocked read returns `null`, so the app shows the login screen instead of hanging (same outcome as R-06 on Android).
- Logout works with Supabase: `_signOut` removes the session through the adapter after the server call. The service worker only caches same-origin GET requests, so it does not store Supabase responses.
- Token renewal is not doubled on the web: `startAutoRefresh()` removes Supabase's own visibility listener, after which the existing AppState watcher controls it.
- The CSS grain is gone and the dark `body` background stays (ADR008 §4). React Native Web turns the overlay's `pointerEvents: 'none'` into CSS for the overlay and its child, so clicks pass through.
- The Android storage file and its tests are not in the diff. The new code has JSDoc with Story_011, and the tests cover all unit scenarios of the story.

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-22 | Non-blocking | `src/services/secureSessionStorage.web.ts:36-39`, `app/login.tsx:50-51` | When the browser blocks storage or it is full, `setItem` rejects. Supabase rethrows this from `signInWithPassword`, so a correct password still does not log in, and the login screen shows the browser's technical error (e.g. "Failed to read the 'localStorage' property…"). Failing is consistent with Android, but the JSDoc of `setItem` and TA-10 ("treated as logged out") do not say that logging in is impossible, and only the blocked read is tested. | Document that `setItem` rejects and login then fails, and add a test for it. Optional: throw an error with a short, readable message. |
| R-23 | Non-blocking | `.adf/architecture/architecture.md:203` (R-9), `.adf/architecture/ADR008-universal-app-web-and-cypress-e2e.md:94` | `localStorage` is shared per origin, not per path. The app runs on `https://seppedb.github.io/movie-night/`, so a script on any other GitHub Pages project of the same account can read the login token. The accepted risk only considers scripts on Movie Night's own pages. | Add this to R-9 and keep untrusted or third-party scripts off other Pages sites of the account. A custom domain would separate them, but is not needed for this story. |
| R-24 | Non-blocking | `.adf/project-context.md:113`, `.adf/project-context.md:115` | Outdated after this story: it still says the web build cannot keep a login and that `+html.tsx` has a duplicate CSS grain. Agents read this file first, so a later story could start from the wrong state. | Update both lines. |

**AC coverage:** AC1–AC3 follow from the code, the unit tests and the reported browser check and M-21; AC4 from the code and M-21; AC5 from the unchanged Android storage, the reported exports and M-22.

**Checks run in this review:** `npx tsc --noEmit` pass; `npx jest` pass (14 suites, 61 tests). Not repeated: both exports, the browser check, M-21 and M-22 (results taken from the development summary). Installing the PWA from the deployed website is still open.

**Recommendation: pass-with-notes** (0 blocking, 3 non-blocking)

**Next action:** optionally handle R-22 and R-24 before committing; check the PWA installation after the deploy.

---

## Story_012 — Test the main flows in a browser with one command

Reviewed on 2026-12-23 against the uncommitted working tree (`git diff HEAD` and the new files).

**Files reviewed:** `cypress/e2e/auth.cy.ts`, `cypress/e2e/groups.cy.ts`, `cypress/e2e/profile.cy.ts`, `cypress/support/commands.ts`, `cypress/support/testData.ts`, `cypress/support/e2e.ts`, `cypress/tsconfig.json`, `cypress.config.mjs`, `cypress.env.example.json`, `package.json`, `package-lock.json`, `.gitignore`, `README.md`, `src/components/TabButton.tsx`, `src/components/primitives/Menu.tsx`, `app/(app)/(tabs)/_layout.tsx`, `app/(app)/group/[id].tsx`, the changed ADF documents; for context the four screens, `AppBar`, `PosterTitle`, `useToast`, `authService.ts`, `groupService.ts`, the SQL scripts, `.github/workflows/deploy.yml` and the installed `start-server-and-test` 3.0.13 and Cypress 13.17.0

**Positive signals**
- Cleanup is safe: it only opens rows whose text starts with `E2E `, always from a freshly loaded Groups tab, and waits for the list to load. The server only lets an owner delete a group, so a member can only leave. A failed delete stays on the group page and fails the run instead of being hidden.
- Leftovers are handled before and after the group tests for both accounts; the profile test restores the name in `afterEach`, also when the test fails.
- Login details: `cypress.env.json` is git-ignored and was never committed, the example file is empty, the password is typed with `log: false` in a masked field, and videos are off. Session names contain only `owner` / `member`.
- Logging out ends all sessions of the owner account, but logins are not shared between spec files, so the other specs are not affected.
- The change from ADR008 is justified and noted in the ADR: no new server package, and the tests now also cover the `/movie-night` path.
- Deployment: the workflow does not run Cypress or the new scripts. The lock file only gains packages, is consistent with `package.json`, and Node 24 meets the engine requirement of the new package.
- The app changes only add `testID`s; roles, labels and behaviour are the same.

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-25 | Non-blocking | `cypress/e2e/groups.cy.ts:23` | The selector `[data-testid^="group-"]` also matches `group-title` on the group page, which shows the same name. If the back button does nothing, the check still passes on the page title, so "shows it on the Groups tab" is not really tested. | First check that the group page is gone, e.g. `cy.getByTestId('group-title').should('not.exist')`, or that the path no longer contains `/group/`. |
| R-26 | Non-blocking | `package.json:13-14` | A run can pass on an old build. If `npm run e2e:web` is still open in another terminal (the README suggests this for watching), port 4173 already answers, so Cypress starts before the new build is ready. `start-server-and-test` stops watching its own server from then on, so a failed build or the `--strictPort` error no longer fails the run. | Build before starting the server: `"e2e": "expo export --platform web && start-server-and-test …"`, with only `vite preview` as the server command. A failed build then stops the run, and an open preview serves the new `dist/`. |
| R-27 | Non-blocking | `cypress/e2e/profile.cy.ts:13`, `:33`, `:47-49` | Race after an aborted run: `beforeEach` first restores the name, and its "Name saved" toast stays for 2.5 seconds. The test then saves again and can see the old toast, after which `cy.reload()` can cancel the request that is still running. The test then fails although the app works. | Let `saveName` wait until the toast is gone before clicking Save, or reopen the profile after restoring. |
| R-28 | Non-blocking | `cypress/e2e/profile.cy.ts:32` | `replace(' E2E', '')` removes the first match anywhere in the name. An account called "Owner E2E" or "My E2E owner" is permanently renamed to "Owner" or "My owner", which breaks AC3. The current account is not affected (M-24). | Use a more distinctive suffix and only remove it at the end of the name. |
| R-29 | Non-blocking | `cypress/support/commands.ts:43`, `cypress/e2e/profile.cy.ts:11` | `type()` treats text between curly braces as a special key. With a password such as `ab{c1}d` the login fails, and the Cypress error prints the part between the braces in the terminal and the screenshot, despite `log: false`. A display name with braces can't be restored either. | Add `parseSpecialCharSequences: false` to both calls. |
| R-30 | Non-blocking | `README.md:118`, `src/services/authService.ts:7-8` | The README does not say what the test accounts need. The limit of 36 characters (TA-12) is only in the development summary. An account made in the Supabase dashboard has no name, so the app shows its email address; the profile test then saves that address as the name other members see, instead of the original one. | Add one sentence: create the accounts through the app's sign-up screen, with a name of at most 36 characters. |
| R-31 | Non-blocking | `.adf/architecture/architecture.md:106`, `.adf/architecture/C4-2-containers.drawio` | Not updated with the rest: the first still names `cypress.config.js`, the diagram still says the tests run against the web dev server. | Update both texts. |

**AC coverage:** AC1 from the scripts and M-24 (R-26 is about a second server being open); AC2 from the `before` / `after` hooks and M-24; AC3 from `afterEach` and M-24, except for names that contain ` E2E` (R-28); AC4 from `.gitignore`, the empty example file and the Git history of `cypress.env.json`; AC5 from `groups.cy.ts` and `profile.cy.ts`. All happy and negative scenarios of the story have a test. Story_013 can reuse the commands and the cleanup.

**Checks run in this review:** `npx tsc --noEmit` pass; `npx tsc --noEmit -p cypress` pass; `npx jest` pass (16 suites, 69 tests); `npm ls --all --package-lock-only` without errors. Not run, because it logs in to the real database: `npm run e2e`. Its results, the broken-on-purpose check and M-24 are taken from the development summary. R-25 to R-29 come from reading the code, not from a run. `cypress.env.json` and `.env` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 7 non-blocking)

**Next action:** preferably fix R-25 and R-26 before committing, because they can hide a broken app; R-27 to R-29 are small fixes in the same files. Then run `npm run e2e` once more.
