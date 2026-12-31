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

---

## Story_006 — Know when I'm offline, Story_007 — Read my groups while offline, and Story_008 — Log out of the app

Reviewed on 2026-12-29 against the uncommitted working tree on top of `e9b57b6` (`git diff HEAD` and the new files).

**Files reviewed:** all changed and new files in `src/`, `app/`, `__tests__/` and `cypress/e2e/offline.cy.ts`, `jest.setup.ts`, `package.json`, `README.md` and the changed ADF documents; for context `secureSessionStorage.ts` / `.web.ts`, `useVoting`, the suggest and vote screens and the SQL scripts, and the source of `@supabase/auth-js` 2.118.0, `postgrest-js`, `supabase-js`, `expo/fetch` and NetInfo 12.0.1 (JavaScript and Android)

**Positive signals**
- **Saved data per user:** the key holds the user, and nothing is saved when another user, or nobody, is logged in by then. Logging out first removes the user and then the data.
- **Logging out while the login is being renewed:** Supabase notices that the stored login is gone, and throws the new one away.
- **No wrong logout offline:** a lost connection or a time limit keeps the login. Only a refusal by the server removes it.
- **Time limit:** one place for every request, including the login and the film search.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-77 | Non-blocking (fix recommended) | `src/services/requireConnection.ts:23-24` | A request still goes out without a login when Supabase finds no stored login and gives no error. The groups are then an empty list, and that replaces the good saved list. Situation 1, in the browser: two tabs are open, and the member logs out offline in one. That doesn't tell the other tab, because the login is removed outside Supabase. When the connection returns, the other tab still looks logged in and says "No groups yet". Situation 2: secure storage fails once while reading, which `secureSessionStorage` reports as "nothing stored". Reproduced in Jest with the real Supabase library and a failing storage: the request had no login of the user, and `[]` was the result. In the hook, `[]` then replaced the saved groups. The two tabs were judged by reading. | Also stop when there is no login: `if (error !== null \|\| data.session === null)`. The saved data then stays, with an error. Some tests imitate "no login, no error" and need a login in their mock. |
| R-78 | Non-blocking (fix strongly recommended) | `src/services/authService.ts:144-155`, `src/services/requireConnection.ts:23` | After more than about an hour offline, the app can stay blocked for up to a minute after the connection returns. The banner is gone, but every page and action says "Something went wrong. Check your connection and try again", and "Try again" does nothing. Cause: while offline, Supabase keeps trying to renew the login every 30 seconds. After a failure it refuses to try again for 60 seconds. Measured with the real library, with the app open: up to 60 seconds. The comment in `useCachedData` knows this delay, but the user gets a wrong explanation. This is the case that wasn't confirmed on a phone. | Stop the renewing while offline and start it when the connection returns (`stopAutoRefresh` / `startAutoRefresh`, also depending on `isOnline`). Tried: the app then works within 2 seconds. Also skip `revalidateStoredLogin` while offline. After opening the app offline a shorter wait can remain, because Supabase tries once by itself at the start. |
| R-79 | Non-blocking (fix recommended) | `app/(app)/(tabs)/settings.tsx:96-102`, `src/services/authService.ts:63` | A member can be logged in again after logging out. Situation: on a slow connection they tap "Save name" and then "Log out". When the answer to the name arrives after logging out, Supabase stores the old login again and reports a user. The app then leaves the login screen by itself. Reproduced with the real library and delayed answers, online and offline. Online, the server has ended the login, so the next check sends the user back to the login screen. The order of answers on the real server was not tested. The library already did this before these stories. | Don't allow "Log out" while the name is being saved. `StyledButton` has no `disabled` yet; ignoring the tap, or waiting for the save before logging out, also works. |
| R-80 | Non-blocking | `src/services/authService.ts:59-66`, `app/(app)/(tabs)/settings.tsx:36`, `89` | Story_006 AC4 says that no partial change remains, but here one can. The summary lists this as a choice, with "the user can save again". That isn't possible for somebody who wants to keep the old name. Situation: Anna changes her name to Bob, and the connection drops between the two steps. The others see Bob, and her own Settings show Anna. When she types Anna again, the Save button disappears, because nothing seems changed. She has to save another name first. By reading. | Change the name in one request: only `updateUser`, and a database trigger that copies the name to `profiles`, like the one for signing up. This needs a new SQL script. Or accept it, and correct the AC and the summary. |
| R-81 | Non-blocking | `src/hooks/useCachedData.ts:41-62`, `src/services/authService.ts:42-53` | On a bad connection that the phone still calls online, waiting takes longer than 15 seconds. When the login needs renewing, Supabase tries twice. Measured with a server that never answers: saved groups appear after 15 seconds, or 31 when the login needs renewing. Logging out takes as long, with only a spinner. The limit per request does work. | Show the saved data right away when the page is still empty, and replace it when the answer arrives. For logging out, 31 seconds is acceptable, or wait a few seconds at most for the server. |
| R-82 | Non-blocking | `src/services/connection.ts:10-12` | The app can think it's offline while it isn't. (a) Android only calls a network good after its own check with Google. On Wi-Fi that blocks this check, but not Supabase, the app stays offline and blocks everything, also logging in. Before these stories that worked. NetInfo also calls a VPN offline when Android reports a speed of 0. (b) The comment says that what isn't known yet counts as online, but NetInfo's Android code gives `isConnected: false` for the type `unknown`. If the app asks before Android has answered, the banner can appear for a moment at the start. Both from the source; not seen on a phone. | (a) Accept it and write it down as a known limit: Android itself also says "no internet" there. (b) Count the type `unknown` as online, and add it to the test. |
| R-83 | Non-blocking (small) | `src/state/useAuthStore.ts:43-49` | Saved data is only removed at the moment of logging out. When the app starts and finds no login, for example because secure storage can't be read, the login screen appears but the groups stay on the phone. ADR002 says the cache is cleared then. Nobody else sees them in the app, because the key holds the user. Reproduced in Jest. | Also call `clearCache()` when `getCurrentUser` gives `null`. This also repairs a removal that failed earlier. |
| R-84 | Non-blocking (small) | `app/login.tsx:71-73` | No test notices when the banner is missing from the login screen (Story_006, AC1). Tried: without it, no extra test fails. | Add one test to `login.test.tsx`. |

**AC coverage**

| AC | Result |
| --- | --- |
| Story_006, 1 and 2 — Banner | Met: tests; M-98. Login screen without a test: see R-84. Wrongly offline: see R-82 |
| Story_006, 3 — Actions say that they need a connection | Met: tests for all 21 actions; M-99 |
| Story_006, 4 — Connection drops during an action | Met, except for changing the name: see R-80 |
| Story_006, 5 — Log out offline | Met: tests; M-102 |
| Story_007, 1 — Groups and profile offline | Met: tests; M-98 |
| Story_007, 2 — Opened offline | Met: tests, and with the real library for a login that needs renewing; M-100 |
| Story_007, 3 — Group that was never opened | Met: tests; M-99 |
| Story_007, 4 — Latest data when the connection returns | Met: tests; M-98. After a long time offline up to a minute late: see R-78 |
| Story_007, 5 — Only your own data | Met: tests; M-103 |
| Story_008, 1 — Log out online | Met: tests. While a name is being saved: see R-79 |
| Story_008, 2 — Log out offline | Met: tests; M-102 |
| Story_008, 3 — Another account | Met: tests; M-103 |
| Story_008, 4 — Login screen after opening again | Met: tests; M-102 |
| Story_008, 5 — Nothing left in the browser | Met for one tab: `offline.cy.ts`. With a second tab: see R-77 |
| Story_025, 2 — Logged out offline | Met: tests; M-104 |

**Checks run in this review:** `npx tsc --noEmit` pass. `npx jest`: all 384 tests pass, in two shards at the same time. In a temporary copy, the real Supabase library ran with imitated storage and network, for R-77 to R-79, R-81 and R-83. Five mistakes were made there on purpose; only the missing banner on the login screen wasn't noticed.

Judged and right:
- **Ignoring `INITIAL_SESSION`:** the stored user is used instead. A login refused at the start does give a logout event, and the saved data is then removed (tried).
- **`useCachedData`:** only the last request counts. A renewed login causes at most one extra load after a failure, not a loop. Going back and forth quickly loads again each time, which is cheap while offline.
- **Kinds of errors:** a time limit has no code in `postgrest-js`, so it counts as a lost connection and the saved data is shown.
- **NetInfo on Android:** uses Android's own answer, so there are no extra requests to Google. The versions fit Expo SDK 58.
- **Backup:** the generated Android project doesn't include the saved data in Google's backup.
- **Notifications:** taking the phone off the list needs no login, and runs when the connection returns.
- **Accessibility:** the banner is announced, because its outer view is always there. Not tried with TalkBack.

Not checked: a real phone, TalkBack, `npm run e2e`, and how the real server treats a renewal whose answer got lost. M-97 to M-105 are taken from the developer's report. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 8 non-blocking)

**Next action:** fix R-77, R-78 and R-79 with tests. R-83, R-84 and R-82 (b) are a few lines and can go along. Decide on R-80, R-81 and R-82 (a): fix or accept.

---

## Story_005 — Share a group invite through my phone's apps

Reviewed on 2026-12-29 against the uncommitted working tree on top of `fe45281` (`git diff HEAD`).

**Files reviewed:** `src/utils/format.ts`, `app/(app)/group/[id].tsx`, their tests, `cypress/e2e/groups.cy.ts` and the changed ADF documents; for context `StyledButton`, `useToast`, `analysis.md` §3.4, ADR008 §5, and the source of `Share` in `react-native` (JavaScript and Android) and `react-native-web`

**Positive signals**
- **One place for the text:** `inviteMessage` is a pure function with its own test, as ADR007 asks.
- **Cancelling:** Android's `ShareModule` answers "shared" as soon as the share sheet opens. Keeping the invite sheet open is therefore the only way to meet AC2.
- **Browser-only code is gone:** no `window.location` or `navigator.clipboard` is left in the app.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-85 | Non-blocking (small) | `app/(app)/group/[id].tsx:136-146` | "Share invite" still works while a new code is being made. Situation: the owner taps "Make a new code" on a slow connection, and then "Share invite" before the answer arrives. The message then has the old code, which stops working a moment later, so friends can't join with it. By reading: only the "Make a new code" button is blocked by `isBusy`. This was already so before this story, but it touches AC4. | Also stop when busy: `if (group === null \|\| isBusy) return;`, with a test. |
| R-86 | Non-blocking (small) | `app/(app)/group/[id].tsx:140-145` | A quick double tap in a browser can look like a failure. While the first share is open, the browser refuses a second one with an `InvalidStateError`, not an `AbortError`. The invite sheet then closes and the code appears in a message, although the first share dialog works. By reading, and from the Web Share standard; not tried in a browser. | Ignore a tap while a share is still open, for example with a `useRef`. Or also ignore `InvalidStateError`. |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — Share sheet with the text | Met: unit, screen and browser test; M-109 |
| 2 — Cancelling changes nothing | Met: screen tests for Android's answer and the browser's `AbortError`; M-109 |
| 3 — Sharing fails | Met: screen test |
| 4 — New code | Met: screen test; M-110. While the new code is being made: see R-85 |
| 5 — Browser without a share function | Met: screen and browser test. `react-native-web` rejects with an `Error` there |

**Checks run in this review:** `npx tsc --noEmit` pass. `npx jest screens/group format`: all 67 tests pass.

Judged and right:
- **`Share.share` without `url` and `title`:** both are optional on Android and in the browser.
- **Closing the sheet after an error:** the message would otherwise be behind the sheet.
- **Documents:** they match the code. The old link and clipboard are only mentioned as history, in the context of ADR007 and in the summary.

Not checked: a real phone, a real share dialog in a browser, and `npm run e2e` (M-111 is open). M-109 and M-110 are taken from the developer's report. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 2 non-blocking)

**Next action:** fix R-85 (one line and a test), and R-86 along with it or accept it. Then run M-111.

## Story_029 — Use the app with a screen reader

Reviewed on 2026-12-29 against the uncommitted working tree on top of `31b024d` (`git diff HEAD`). Scope as limited by DEC-030: labels and contrast.

**Files reviewed:** all changed files in `app/` and `src/components/`, `AnnouncedText.tsx`, `accessibility.test.tsx`, `theme.test.ts`, `accessibility.cy.ts` and the changed ADF documents; for context the other components that are used on a screen, and the source of `Text`, `View`, `Pressable`, `Modal` and Android's accessibility code in `react-native`, and `Modal`, `Pressable` and `createDOMProps` in `react-native-web`

**Positive signals**
- **Fixed in the shared components:** every screen gets the labels without its own code.
- **`aria-busy` and `aria-selected`:** the right choice, because they work on both platforms. React Native Web ignores `accessibilityState`.
- **Menu colour:** the only text with too little contrast was found, although it is only visible while pressing.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-87 | Non-blocking (check on the phone first) | `src/components/primitives/AnnouncedText.tsx:8`, used in `InputField.tsx:62`, `ErrorState.tsx:20`, `login.tsx:98`, `group/[id].tsx:325`, `:395` | On Android, a new error may not be read out by itself (AC3). The live region appears together with its text, and Android reports changes inside a region that is already there. Situation: a member with TalkBack logs in without a password; the error appears, but nothing is said. `OfflineBanner` and `NotificationSetting` keep the outer view on screen for this reason, and `OfflineBanner` says so in its comment. In a browser the role `alert` covers this. **Suspected**, from reading; the toast works the same way and was never tried with TalkBack. The unit test only checks the attributes, so it can't notice this. | Let M-112 decide, and also listen to a toast there. If it stays silent: always render the outer view and only put the text in it when there is one, as in `OfflineBanner`. |
| R-88 | Non-blocking (small, fix recommended) | `app/(app)/group/[id]/suggest.tsx:77-88` | While a film is being added, only a spinner without a name replaces the plus. The row doesn't say that it is busy (AC5). Situation: a member with a screen reader taps a film on a slow connection, hears nothing, and taps another film, which is ignored without a message. **Confirmed by reading:** `FilmRow` and `ListRow` have no busy state. | Give `ListRow` and `FilmRow` an `isBusy` that sets `aria-busy` on the `Pressable`, with a test. |
| R-89 | Non-blocking (small) | `src/components/primitives/Menu.tsx:29` | In the browser, the group menu is still a dialog without a name. The sheet and the dialog got `aria-label`, the menu didn't. **Confirmed by reading:** React Native Web gives every open `Modal` the role `dialog`. | `aria-label="Menu"` on the `Modal`. |
| R-90 | Non-blocking (small) | `app/(app)/group/[id].tsx:386-393` | In the browser, the invite code may still be read as a word. The label is on a `div` without a role, and the ARIA standard doesn't allow a name there, so screen readers may ignore it. On Android it works. That the `div` has no role is **confirmed by reading**; what a screen reader does with it is **suspected**. No criterion asks for this. | Accept it, and write "on Android" in the table of `development-summary.md`. |

**AC coverage**

| AC | Result |
| --- | --- |
| 1 — Label and role | Met for every control in use. Only the name of the menu as a whole is missing in the browser: R-89 |
| 3 — Errors and toasts | Met in the browser, by reading; on Android open until M-112: R-87 |
| 5 — Selected, switched on, busy | Met for tabs, the notification switch and `StyledButton`; not for a film being added: R-88 |
| 7 — Contrast | Met: calculated again, the lowest is 4.7:1 (the grey text on the raised background) |

**Checks run in this review:** `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` pass. `npx jest accessibility theme`: all 28 tests pass.

Judged and right:
- **`aria-label` on `Modal`:** Android ignores it without harm; there the title is a heading.
- **Hidden icons:** every button with only an icon has its own label.
- **`Card`, `Checkbox`, `Radio`, `Tag` and `NavItem`:** their controls have no role, but no screen uses them.
- **`accessibilityState` in `NotificationSetting`:** the switch is only shown in the Android app, where it works.

Worth knowing: `accessibility.cy.ts` doesn't visit the voting screen, search results, the member sheet or a dialog. Their controls were checked by reading.

Not checked: a real phone, TalkBack, a screen reader in a browser, and `npm run e2e` (M-112 and M-113 are open). The look was only judged by reading. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 4 non-blocking)

**Next action:** fix R-88 and R-89, accept R-90, and let M-112 decide about R-87.

## REF-002 — Calmer group page

Reviewed on 2026-12-31 against the uncommitted working tree on top of `05a49f9` (`git diff HEAD`). Scope: the code of REF-002. DEC-031, Story_010 and the trackers are not reviewed.

**Files reviewed:** `app/(app)/group/[id].tsx`, `app/(app)/group/[id]/members.tsx`, `MembersButton.tsx`, `MovieNightSection.tsx`, their tests, the changed Cypress files, and `README.md`, `project-context.md` and `architecture.md`; for context `useCachedData`, `useNotificationTaps`, `AppBar`, `BottomSheet`, `Dialog`, `ListRow`, `groupService` and `002_group_management.sql`

**Positive signals**
- **The group page got simpler:** everything about managing members is gone from it, with no unused code left.
- **D-4 and D-10 are kept:** the sheet and dialog keep their texts while closing, and the page doesn't wait for the reload.

### Blocking

None.

### Non-blocking

| # | Severity | File:line | Finding | Suggested action |
| --- | --- | --- | --- | --- |
| R-91 | Non-blocking (small) | `__tests__/screens/members.test.tsx:68-89`, for `app/(app)/group/[id]/members.tsx:83-86` | No test notices when Cancel works again while a member is being removed (R-42). The members page has its own copy of this check, and the existing test only covers the one on the group page. Scenario: someone later removes `if (!isBusy)`; an owner on a slow connection taps Remove and then Cancel, the dialog closes, and the member is removed anyway. The code itself is right. **New. Confirmed by running:** without the check, all 7 tests still pass (in a temporary copy). | One test: let `removeMember` stay pending, press Cancel and expect the dialog to still be there. |
| R-92 | Non-blocking (small) | `app/(app)/group/[id]/members.tsx:75-76` | After a refusal, the old list stays. Scenario: Ben leaves the group while Anna has the members open. She makes him owner and reads "That person is not a member of this group.", but Ben is still in the list until she refreshes. The same happens when someone else has become the owner. For films, the group page does reload then (D-11). **Already there before the move. Confirmed by running** a temporary test: the group is loaded once, and Ben is still listed. | Also call `reload()` in the `catch`, with a check in the existing test for a failure. |

**Checks run in this review:** `npx tsc --noEmit` and `npx tsc --noEmit -p cypress` pass. `npx jest screens/members screens/group MovieNightSection`: all 104 tests pass.

Judged by reading and right:
- **Two pages with `group:<id>`:** each has its own state, and only the page in front reloads on focus or when the app returns. Going back loads the group again, so the number of members and the owner's options are updated. Until then, or if loading fails, the old ones stay; the database refuses what is no longer allowed.
- **Removed from the group while on the members page:** the next load shows the message and removes the saved data; the list stays, as on the group page.
- **Tapped notification:** `dismissTo('/')` also closes the members page, because it is in the same stack as the search and voting pages.
- **Back button:** goes to the group. After opening the address directly in a browser it goes to the groups, like the other two pages.
- **Offline:** the members can be read, and managing says that it needs a connection.
- **Accessibility:** the button has a role, its text as the name and a height of 48; the rows are 56. Insets are the same as on the other pages.

Worth knowing, no action needed:
- On a slow connection the members page can show a spinner for up to 2 seconds before the saved list appears (R-81). Before, the list was already on the page.
- A very fast double tap on the number of members may open the page twice, so going back takes two taps. **Suspected**; "Suggest a film" and "Vote" open their page in the same way.
- The three documents match the code. ADR012 §2 still says that the members are below the night; that was the decision at the time.

Not checked: a real phone, and `npm run e2e` (M-115 is open). M-114 is taken from the developer's report. `.env` and `cypress.env.json` were not opened.

**Recommendation: pass-with-notes** (0 blocking, 2 non-blocking)

**Next action:** fix R-91 and R-92 together (one line and two small tests), or accept them. Then run M-115.
