# Project Context — Movie Night

Last updated: 2026-11-29

## Business context

- **Product:** Movie Night, a mobile web app (PWA) that helps a group of people pick a film for a movie night together: create a group, suggest films, vote by swiping, see the winner.
- **Why:** choosing a film in a group is slow and unfair ("I don't mind, you pick"); the app makes it a quick, shared decision.
- **Audience:** friend groups, roommates, couples/families and film clubs, roughly 18–35, who plan evenings in a group chat. See the README "The idea" section for audience, roadmap and competitors.
- **Setting:** a school project for a mobile development course (UCLL, 2026–2027). Built and maintained by one student developer.
- **Course requirements (current):**
  1. A working application.
  2. Login functionality, with a demo login shared in the README.
  3. The committed `.adf` folder and agents describing features, development and testing.
  4. At least one native feature, described in the README with how to test it (options: camera/photo upload, notifications, settings takeover, Bluetooth, biometric login, GPS/location, contacts/calendar).
  5. Consistent UX and UI.
  6. A settings screen to change settings and profile.
- **Expected future requirements:** login and account features are likely to grow, e.g. two-factor authentication (2FA) and OAuth login (e.g. Google). Authentication design should not assume email + password is the only sign-in method.

## Functional context

Implemented today:

- **Authentication:** email + password sign-up and login (Supabase Auth). Email confirmation is currently turned off. Display name is set at sign-up.
- **Groups:** list your groups; create a group (gets a 6-character invite code); join a group with an invite code; view members.
- **Group management:** each group has one owner (crown icon). The owner can rename the group, make a new invite code, transfer ownership, remove members and delete the group. Any member can invite friends (share sheet) and leave. When the owner leaves, ownership moves to the member who joined earliest; when the last member leaves, the group is deleted.
- **Profile:** change display name, see email, log out.
- **PWA:** installable on Android (manifest, icons), service worker with network-first offline fallback.

Planned (see README roadmap and `TODO.md`):

- Movie search via the TMDB API (through a Supabase Edge Function so the key stays secret).
- Movie nights inside a group: suggest films → swipe-vote → ranked results → start a new night.
- User management: real emails (custom SMTP), forgot password, 2FA, change email/password, delete account.

Domain terms in use: **group** (the people, with members, an owner and an invite code), **night** (reserved for one future movie evening inside a group), **member**, **owner**, **invite code**, **display name**.

## Technical context

### Stack

| Area | Choice |
|---|---|
| Framework | Expo SDK 58, React Native 0.88, React 19.3, React Native Web 0.21 |
| Language | TypeScript 6 (strict, `noUnusedLocals`, `noUnusedParameters`), path alias `@/*` → `src/*` |
| Routing | Expo Router 58 (file-based), typed routes, static web output (`web.output: "static"`) |
| State | Zustand 5 (`src/state/useAuthStore.ts` for the logged-in user); screen data in local component state |
| Backend | Supabase: Auth + PostgreSQL with Row Level Security; mutations through `security definer` SQL functions (RPC) |
| Fonts / icons | `@expo-google-fonts/fraunces` (headings), `@expo-google-fonts/dm-sans` (body), `@expo/vector-icons` (Ionicons; MaterialCommunityIcons for the crown) |
| Hosting | GitHub Pages at `https://seppedb.github.io/movie-night/` (base path `/movie-night`) |
| Target platform | **Android only** (Chrome / installed PWA). iOS/iPhone-specific work is out of scope. |

### Project structure

```
app/                     Expo Router screens
  _layout.tsx            Root: auth init, fonts, dark background
  login.tsx              Login / sign-up
  +html.tsx              HTML template: manifest, service worker registration, page CSS
  (app)/_layout.tsx      Auth guard (redirect to /login) + Stack navigator
  (app)/(tabs)/          Bottom-tab screens: index.tsx (Groups), profile.tsx (Profile)
  (app)/group/[id].tsx   Group detail (members, ⋮ menu, sheets, dialogs)
src/
  components/            App components: AppBar, BottomSheet, Dialog, Fab, IconButton, SheetOption, StyledButton, TabButton
  components/primitives/ Starter design primitives (Text, Stack, Screen, InputField, Menu, Toast, Avatar, …) with Storybook stories
  services/              Supabase access: api.ts (client), authService.ts, groupService.ts
  state/                 Zustand stores
  types/                 Domain types (User, Group, GroupDetails, GroupMember)
  theme.ts               Colours, fonts, spacing, radius, layout sizes
public/                  manifest.json, sw.js, icons
supabase/                SQL scripts, run in order in the Supabase SQL Editor (001_groups.sql, 002_group_management.sql)
```

### Data and security

- Tables: `profiles`, `groups` (with `owner_id`), `group_members`. RLS on all; members only see their own groups and fellow members.
- Writes to groups and memberships go only through SQL functions: `create_group`, `join_group`, `leave_group`, `delete_group`, `rename_group`, `transfer_ownership`, `remove_member`, `new_invite_code`. Each checks the caller (`auth.uid()`) and ownership itself.
- Profiles are created by a trigger on sign-up; display name updates write both auth metadata and `profiles`.
- The Supabase publishable (anon) key is public by design (bundled in the web app); the service-role key must never be used client-side.
- Schema changes are new numbered SQL files in `supabase/`, applied manually by the developer.

### Configuration and build

- Env vars (`.env`, not committed): `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`. In CI they come from GitHub repository variables.
- Local dev: `npx expo start --web` (dev server does not apply the `/movie-night` base path, so PWA files 404 in dev — expected).
- Production build: `npx expo export --platform web` → `dist/`.
- Deploy: GitHub Actions (`.github/workflows/deploy.yml`) on push to `main`: Node 24, `npm ci`, export, copy `index.html` to `404.html`, publish to Pages.
- Type check: `npx tsc --noEmit`.
- A scheduled external workflow pings Supabase daily so the free project is not paused.

### Testing

- **No unit/component test framework** is set up yet.
- Cypress 13 end-to-end: one spec `cypress/e2e/login.cy.ts` (uses placeholder credentials; `baseUrl` `http://localhost:8081`).
- Storybook 10 (Vite) with stories for the primitives.
- Manual testing on a Samsung Galaxy S24 and in browser device emulation at 360 / 384 / 412 px widths.

### Development conventions

- Styling: React Native `StyleSheet.create` blocks at the **bottom** of each file; inline styles only for runtime values (e.g. a `color` prop). All colours, fonts and sizes come from `src/theme.ts`.
- UI style: dark "late-night poster" look — near-black background, warm off-white text, single popcorn-yellow accent, Fraunces serif headlines ending in a yellow full stop, underline inputs, nearly square corners, film-grain overlay.
- Android interaction patterns: top app bar, bottom tab bar, floating "+" button, bottom sheets, ⋮ overflow menu, confirmation dialogs (stacked buttons), toasts, Android share sheet; tap targets ≥ 48 px.
- Code comments have so far been kept minimal.
- Git: feature branches merged into `main`; `main` deploys automatically.

## Open context gaps

- Which native feature(s) to implement for course requirement 4.
- What the settings screen should contain beyond profile (requirement 6).
- Which test framework and test levels to adopt for automated tests.
