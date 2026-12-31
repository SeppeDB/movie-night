# Project Context — Movie Night

Last updated: 2026-12-23 (native feature is now notifications; course guidance from all slides; local Android build)

## Business context

- **Product:** Movie Night, a native Android app that also runs in the browser as a PWA (one Expo / React Native codebase), that helps a group of people pick a film for a movie night together: create a group, suggest films, vote by swiping, see the winner.
- **Why:** choosing a film in a group is slow and unfair ("I don't mind, you pick"); the app makes it a quick, shared decision.
- **Audience:** friend groups, roommates, couples/families and film clubs, roughly 18–35, who plan evenings in a group chat. See the README "The idea" section for audience, roadmap and competitors.
- **Setting:** a school project for a mobile development course (UCLL, 2026–2027). Built and maintained by one student developer.
- **Current assignment:** a native mobile app. The web/PWA version (first assignment, GitHub Pages) **must keep working for all non-native features**: the course requires end-to-end tests with a browser tool such as Cypress (confirmed with the teacher, 2026-12-01). Native-only features get a simple web alternative.
- **Course requirements (current):**
  1. A working application.
  2. Login functionality, with a demo login shared in the README.
  3. The committed `.adf` folder and agents describing features, development and testing.
  4. At least one native feature, described in the README with how to test it (options: camera/photo upload, notifications, settings takeover, Bluetooth, biometric login, GPS/location, contacts/calendar).
  5. Consistent UX and UI.
  6. A settings screen to change settings and profile.
- **Course guidance on users, login and settings** (lesson 7 slides, "User management, login & user settings"):
  - Supabase Auth is the recommended user management system for this setup.
  - Native apps keep users logged in for long periods: store tokens in secure storage (Android Keystore via e.g. `expo-secure-store`), **not** in AsyncStorage; refresh access tokens silently; on logout delete tokens and revoke the refresh token.
  - Mobile challenges to handle: biometric login, offline behaviour (cache data while online), syncing the latest user data when the app opens, and email verification / 2FA links that must open the **app** (Android App Links / deep links) with a fallback.
  - Users can update their profile; access control follows roles from the user management system.
  - Settings = user settings (name, details) + app preferences (language, colours/dark mode, privacy, notification preferences); stored locally and synced to the backend when tied to the account; system-level permissions are changed in Android Settings → Apps → [App], and apps can link there.
  - Permissions (camera, location, notifications, …): ask only when needed, explain why, handle "deny" gracefully, always use the OS dialogs.
  - Settings screens: easy to find, short explanations next to toggles, let users revoke access, offer a "Reset settings" option.
- **Expected future requirements:** login and account features are likely to grow, e.g. two-factor authentication (2FA) and OAuth login (e.g. Google). Authentication design should not assume email + password is the only sign-in method.
- **Course guidance on code, UX and testing** (lessons 2, 3, 5, 6 and 8 slides):
  - Code: everything typed; API calls only in `src/services/`; extend the starter's base components and keep its folder structure. The slides also say "no `null`" and no uncommented `as`; the current typed use of both is fine (the teacher already gave feedback on the code), so no refactor is needed.
  - UX: clear hierarchy, consistency, visible feedback for every action, familiar patterns (e.g. pull to refresh), few form fields with autofill, confirmation for critical actions, touch targets of at least 44 px within thumb reach.
  - Accessibility: screen reader labels, high contrast, text resizing.
  - Offline: show a "no internet" banner and keep previously loaded data available.
  - Testing: unit tests plus browser E2E tests that cover at least every tab, based on step-by-step validation criteria per feature; run before each commit.

## Functional context

Implemented today:

- **Authentication:** email + password sign-up and login (Supabase Auth). Email confirmation is currently turned off. Display name is set at sign-up.
- **Groups:** list your groups; create a group (gets a 6-character invite code); join a group with an invite code; view members.
- **Group management:** each group has one owner (crown icon). The owner can rename the group, make a new invite code, transfer ownership, remove members and delete the group. Any member can invite friends (share sheet) and leave. When the owner leaves, ownership moves to the member who joined earliest; when the last member leaves, the group is deleted.
- **Movie night:** every group has one night open for suggestions. Members search TMDB by title and add up to 3 films each, every film once; the group page lists them with who suggested them, and members can remove their own films (the owner any film) (Story_015, Story_016, Story_026). From 2 films the owner can start the voting, which closes the list and is shown to every member (Story_017). Members then vote yes or no on one film at a time, by swiping right or left or with the buttons (Story_022), and can continue later; the group page shows how many members are done, never how they voted (Story_018). The last missing vote ends the voting: everyone sees the same winner and the other films ranked by yes votes; a tie is decided at random, once (Story_019). The owner can also end the voting early; then only the votes given so far count (Story_020). The result stays until the owner starts a new, empty night; the old films and votes are deleted (Story_021).
- **Settings:** change display name, see email, turn notifications on this phone on or off (Android only), log out (Story_030). Logging out takes the phone off the list for notifications (Story_025).
- **Web/PWA:** installable PWA (manifest, icons, service worker) on GitHub Pages; same features except native-only ones. See "Platform-specific code" below.
- **Offline:** a banner on every screen; groups, members, films and profile that were loaded before stay readable (`useCachedData`); changing something says that it needs a connection (`requireConnection`, `whenOnline`); logging out works and removes the saved data (Story_006 to Story_008).

Planned (see README roadmap and `TODO.md`):

- **Notifications (the chosen native feature, requirement 4; decided 2026-12-23):** group members get a notification on their phone when the group owner starts the voting, also when the app is closed. Depends on movie nights. Replaces joining by QR code as the native feature.
- User management: real emails (custom SMTP), forgot password, 2FA, change email/password, delete account.

Domain terms in use: **group** (the people, with members, an owner and an invite code), **night** (reserved for one future movie evening inside a group), **member**, **owner**, **invite code**, **display name**.

## Technical context

### Stack

| Area | Choice |
|---|---|
| Framework | Expo SDK 58, React Native 0.88, React 19.3, React Native Web 0.21 |
| Language | TypeScript 6 (strict, `noUnusedLocals`, `noUnusedParameters`), path alias `@/*` → `src/*` |
| Routing | Expo Router 58 (file-based), typed routes, static web output (`web.output: "static"`) |
| State | Zustand 5 (`src/state/useAuthStore.ts` for the logged-in user, `useConnectivityStore.ts` for the connection); screen data in local component state |
| Backend | Supabase: Auth + PostgreSQL with Row Level Security; mutations through `security definer` SQL functions (RPC) |
| Fonts / icons | `@expo-google-fonts/fraunces` (headings), `@expo-google-fonts/dm-sans` (body), `@expo/vector-icons` (Ionicons; MaterialCommunityIcons for the crown) |
| Target platforms | **Native Android app** (Expo) and the **web/PWA** build of the same code. iOS/iPhone-specific work is out of scope. |
| Native build | Generated at build time from `app.json` (no committed `android/`); package `be.ucll.movienight`; APK via EAS Build for evaluation (see ADR004). Development in Expo Go. |
| Web hosting | GitHub Pages at `https://seppedb.github.io/movie-night/` (base path `/movie-night`) |

### Project structure

```
app/                     Expo Router screens
  _layout.tsx            Root: auth init, fonts, dark background
  login.tsx              Login / sign-up
  +html.tsx              Web-only HTML template (legacy PWA)
  (app)/_layout.tsx      Auth guard (redirect to /login) + Stack navigator
  (app)/(tabs)/          Bottom-tab screens: index.tsx (Groups), settings.tsx (Settings)
  (app)/group/[id].tsx   Group detail (movie night, ⋮ menu, sheets, dialogs)
  (app)/group/[id]/members.tsx  Member list; the owner manages members (REF-002)
  (app)/group/[id]/suggest.tsx  Find and suggest a film
  (app)/group/[id]/vote.tsx     Vote yes or no on the films
src/
  components/            App components: AppBar, BottomSheet, Dialog, Fab, IconButton, SheetOption, StyledButton, TabButton
  components/primitives/ Starter design primitives (Text, Stack, Screen, InputField, Menu, Toast, Avatar, …) with Storybook stories
  services/              Supabase access: api.ts (client), authService.ts, groupService.ts, filmService.ts, movieNightService.ts
  state/                 Zustand stores
  types/                 Domain types (User, Group, GroupDetails, GroupMember, Film, MovieNight)
  theme.ts               Colours, fonts, spacing, radius, layout sizes
public/                  PWA files (manifest.json, sw.js, web icons)
assets/                  Native app icons, splash image, grain texture
supabase/                SQL scripts, run in order in the Supabase SQL Editor (001_groups.sql, 002_group_management.sql, 003_movie_nights.sql, 004_remove_suggestion.sql, 005_start_voting.sql, 006_votes.sql, 007_winner.sql, 008_end_voting.sql, 009_new_night.sql, 010_notifications.sql, 011_remove_push_device.sql)
supabase/functions/      Edge Functions (Deno), deployed by the developer: search-films
```

### Data and security

- Tables: `profiles`, `groups` (with `owner_id`), `group_members`. RLS on all; members only see their own groups and fellow members.
- Writes to groups and memberships go only through SQL functions: `create_group`, `join_group`, `leave_group`, `delete_group`, `rename_group`, `transfer_ownership`, `remove_member`, `new_invite_code`. Each checks the caller (`auth.uid()`) and ownership itself.
- Tables `movie_nights`, `movie_suggestions` and `movie_votes` can't be reached directly, only through `get_movie_night`, `suggest_film`, `remove_suggestion`, `start_voting`, `cast_vote`, `end_voting` and `start_new_night`. These check membership and the rules (ADR009). The result is stored by an internal function, in the same transaction as the last vote or `end_voting`. A trigger gives every new group a night.
- Profiles are created by a trigger on sign-up; display name updates write both auth metadata and `profiles`.
- The Supabase publishable (anon) key is public by design (bundled in the web app); the service-role key must never be used client-side.
- Film search goes through the Edge Function `search-films`, only for logged-in users. The TMDB token is the Supabase secret `TMDB_TOKEN` and must never be in the app, the web build or the repository.
- Schema changes are new numbered SQL files in `supabase/`, applied manually by the developer.

### Configuration and build

- Notifications: Expo project id and `google-services.json` are in the repository and not secret. The Firebase service account key is only in the Expo project and must never be in the app or the repository.
- Env vars (`.env`, not committed): `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`. In CI they come from GitHub repository variables.
- `app.json`: name "Movie Night", slug `movie-night`, scheme `movienight`, package `be.ucll.movienight`, dark interface style, native icons and splash from `assets/`; `web` block and `baseUrl` for the PWA build.
- Local dev: `npx expo start` (Android via Expo Go on the S24) and `npx expo start --web` (browser; the dev server does not apply the `/movie-night` base path).
- Web deploy: GitHub Actions (`.github/workflows/deploy.yml`) on push to `main` exports the web build and publishes it to GitHub Pages.
- Type check: `npx tsc --noEmit`.
- Local Android build: `npx expo prebuild --platform android` generates `android/` (git-ignored), then `assembleRelease` in Android Studio or Gradle makes the APK. On Windows this needs ninja 1.12 or newer in the Android SDK's CMake folder, because of path lengths. APKs are only built when asked for or when something can only be checked in a real build.
- A scheduled external workflow pings Supabase daily so the free project is not paused.

### Platform-specific code

- `src/services/connection.ts` / `connection.web.ts`: whether there is internet, from NetInfo on Android and from the browser itself on the web (Story_006, ADR003).
- `src/services/pushService.ts` / `pushService.web.ts`: notifications with `expo-notifications` on Android; the web version does nothing. In Expo Go the library isn't loaded (Story_023, ADR011). A tap opens the group through `useNotificationTaps` (Story_024).
- `src/services/secureSessionStorage.ts` / `secureSessionStorage.web.ts`: Supabase session in `expo-secure-store` (Android Keystore) or in the browser's `localStorage`, with the same interface.
- `Share.share` on the group page: Android's share sheet, or the browser's own share dialog. A browser without one shows the invite code (Story_005, ADR007).
- `app/+html.tsx`, `public/sw.js`, `public/manifest.json`: web/PWA only (HTML template, service worker registration, manifest, `interactive-widget` viewport setting). The film grain comes from `GrainOverlay` on both platforms.
- `.github/workflows/deploy.yml`: deploys the web/PWA build.

### Testing

- **Jest** (`jest-expo` preset) with **React Native Testing Library 14** (`await render(...)`); run with `npm test`. Tests live next to the code (`*.test.ts(x)`); screen tests in `__tests__/screens/` because every file in `app/` becomes a route, tests of Edge Functions in `__tests__/functions/`.
- **Cypress 13** end-to-end in the browser (course requirement, confirmed with the teacher): `npm run e2e` builds the web app, serves it with `vite preview` on `http://localhost:4173/movie-night/` and runs `cypress/e2e/*.cy.ts`. Uses two test accounts from the git-ignored `cypress.env.json`; groups made by tests start with `E2E `.
- Storybook 10 (Vite) with stories for the primitives.
- Manual testing on a Samsung Galaxy S24 (Expo Go or a release APK), an Android emulator (`x86_64`) and in browser device emulation at 360 / 384 / 412 px widths.

### Development conventions

- Styling: React Native `StyleSheet.create` blocks at the **bottom** of each file; inline styles only for runtime values (e.g. a `color` prop). All colours, fonts and sizes come from `src/theme.ts`.
- UI style: dark "late-night poster" look — near-black background, warm off-white text, single popcorn-yellow accent, Fraunces serif headlines ending in a yellow full stop, underline inputs, nearly square corners, film-grain overlay.
- Android interaction patterns: top app bar, bottom tab bar, floating "+" button, bottom sheets, ⋮ overflow menu, confirmation dialogs (stacked buttons), toasts, Android share sheet; tap targets ≥ 48 dp. Content stays clear of Android's status and navigation bars (safe-area insets). The film grain is a native tiled-image overlay (`GrainOverlay`).
- **Reusable UI parts live in their own component** under `src/components/` (app components) or `src/components/primitives/` (design primitives), one component per file, with its own tests. Screens compose these components instead of repeating inline UI; reusable logic (e.g. toast timing) goes in a hook. One-off layout that appears on a single screen may stay in that screen.
- **UI copy is short:** concise dialog texts (e.g. "Delete Roommates? This can't be undone."), no decorative flavour text.
- **Icons instead of text labels** where the icon is clear (e.g. a crown for the group owner, an icon-only back arrow).
- **Prefer the simpler solution:** when a fix becomes elaborate, choose the simpler approach that is good enough (e.g. a fixed title size with a word joiner instead of measuring text).
- **README is simple and focused:** plain Markdown, no logo or table of contents; overview, install/test instructions, demo login, native feature, and the idea (audience, roadmap, competitors).
- In-code documentation follows the ADF development rules (decided 2026-11-29): JSDoc on every function/component with logic, explaining what and why, with a `Story_###` reference (or `REF-###` for refactors that implement a convention rather than a story). Older code written before ADF has minimal comments.
- Git: feature branches merged into `main`; pushing `main` deploys the web/PWA build.

## Open context gaps

- ~~What the settings screen should contain (requirement 6).~~ Decided by the developer, 2026-12-29: keep it basic. Changing your name (exists already) and a switch for notifications; nothing else.
