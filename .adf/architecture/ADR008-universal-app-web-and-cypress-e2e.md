# ADR008 — Universal app (Android + web/PWA) and Cypress end-to-end tests

- **Status:** Accepted
- **Date:** 2026-12-01
- **Work item:** `native-foundation` (change request; applies to all following work items)
- **Supersedes:** ADR001 decision 2–3 (retire the web build), ADR006 "Cypress removed" and "CI replaces the Pages deploy"
- **Amends:** ADR002 (web session storage), ADR005 (grain on the web), ADR007 (sharing in the browser)
- **Traceability:** CAP-009, BR-WEB-001…003, AF-WEB-001/002, NFR-SEC-003, NFR-TEST-001/002, NFR-COMP-001, C-1, C-3, C-7, C-8, DEC-012…016, A-2

## Context

- The course requires end-to-end tests with a browser tool such as Cypress, so the web/PWA version must keep working for every non-native feature (DEC-012). Native-only features get a simple web alternative (DEC-016).
- The app is one Expo / React Native codebase. React Native Web renders the same components in the browser, and the web export, `+html.tsx`, manifest, service worker and Pages deploy are all still in the repository.
- Most modules used by `native-foundation` also work in the browser: AsyncStorage (backed by `localStorage`), NetInfo (`navigator.onLine`), React Native `Share` (Web Share API when the browser has it), `Image` (CSS background). **`expo-secure-store` has no web implementation**, so the web build cannot keep a login today.
- `app/+html.tsx` still draws the old CSS film grain, so the web shows the grain twice (CSS + `GrainOverlay`).
- Cypress 13, `cypress.config.js` (`baseUrl` `http://localhost:8081`) and one outdated spec with placeholder credentials are present.

## Decision

### 1. One codebase, two delivery targets

- **Android:** native app built with EAS (ADR004).
- **Web/PWA:** static export (`web.output: "static"`, `experiments.baseUrl: "/movie-night"`) published to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`. `app/+html.tsx`, `public/manifest.json`, `public/sw.js` and `public/icons/` stay.
- Screens, components, stores and theme are shared; there are no separate web screens.

### 2. Platform-specific code

- Prefer modules that work on both platforms.
- When a module or API exists on only one platform, put it behind a **service with a platform file**: `name.ts` (native) and `name.web.ts` (web), with the **same exported interface**. Metro picks the right file per platform. Screens and stores never check the platform themselves.
- Browser globals (`window`, `document`, `navigator`, `localStorage`) are only used in `*.web.ts` files or in `app/+html.tsx`.
- Native-only features (e.g. a QR scanner in a later work item) offer the simple web alternative named in their story (DEC-016, AF-WEB-002).

### 3. Web login storage (amends ADR002)

- New `src/services/secureSessionStorage.web.ts` exporting the same adapter (`getItem`, `setItem`, `removeItem`) backed by `window.localStorage`. No chunking (no size limit worth handling).
- The login is kept until logout (DEC-013); logout removes it, and the cache is cleared as on Android (BR-WEB-002).
- During the static export there is no `window`: the adapter returns `null` / does nothing when `typeof window === 'undefined'`.
- `api.ts` keeps one configuration for both platforms (`persistSession`, `autoRefreshToken`, `detectSessionInUrl: false`). The AppState-based refresh watcher also works on the web (React Native Web maps AppState to page visibility).

### 4. Visual layer (amends ADR005)

- `GrainOverlay` is the only grain, on both platforms. Remove the CSS grain (`grain` constant and `body::after` rule) from `app/+html.tsx`; keep the dark `body` background.

### 5. Sharing in the browser (amends ADR007)

- Keep `Share.share({ message })`. In browsers with the Web Share API this opens the browser's share dialog. Where it is missing, `Share.share` rejects and the existing error path shows a toast with the invite code (AF-WEB-001 = AF-INVITE-002). No extra code path.

### 6. End-to-end tests with Cypress (supersedes part of ADR006)

| Topic | Decision |
| --- | --- |
| Tool | Cypress 13 (already installed), Chrome/Electron, against the web build |
| Target | `npx expo start --web` on `http://localhost:8081` (dev server, no base path), using `.env` → the real Supabase project (DEC-014) |
| Command | One command, `npm run e2e`: starts the web dev server, waits for it, runs `cypress run`, stops the server (via the dev dependency `start-server-and-test`). `npm run cypress:open` stays for interactive runs. Local only, not in CI (DEC-015). |
| Test accounts | Two dedicated E2E accounts (owner and member), separate from the demo account (A-2). Two are needed to cover joining a group and owner actions on another member (NFR-TEST-001). |
| Secrets | Credentials in `cypress.env.json` (git-ignored); a committed `cypress.env.example.json` lists the keys. Never the demo password or a real password. Tests only use the publishable key through the app. |
| Selectors | `testID` on React Native components, which React Native Web renders as `data-testid`; selected with `cy.get('[data-testid="…"]')`. |
| Login | Custom command `cy.login(account)` logs in through the UI (wrapped in `cy.session` to reuse the login between tests). |
| Test data | Every group a test creates has a name starting with `E2E `. Tests delete what they create through the app; a `before` hook first deletes leftover `E2E ` groups of the test accounts, so an aborted run does not break the next one. Profile name changes are restored at the end of the test. |
| Specs | `cypress/e2e/auth.cy.ts` (log in, wrong password, log out), `groups.cy.ts` (start a group, join with a code, empty/invalid code), `group-management.cy.ts` (rename, new invite code, transfer ownership, remove member, leave, delete), `settings.cy.ts` (change name; called `profile.cy.ts` until Story_030). Old `login.cy.ts` is replaced. |
| Viewport | `cy.viewport(384, 832)` by default (phone width), matching NFR-COMP-001. |

> **Changed during Story_012 (2026-12-23):** the tests run against the **built** web app instead of the dev server. The dev server renders every page again for each visit, which gave server errors and made it run out of memory after about two minutes. `npm run e2e` now runs `expo export --platform web`, serves `dist/` with `vite preview` (Vite was already installed) on `http://localhost:4173/movie-night/`, runs Cypress and stops the server. The config file is `cypress.config.mjs`, because Cypress 13 can't load a `.js` or `.ts` config with TypeScript 6. Cleaning up after a run is the last **test** of a spec, not an `after` hook: after a failed test, Cypress doesn't wait for anything in a hook. Everything else in this section still applies.

### 7. Test levels after this decision (updates ADR006)

| Level | Tool | Runs |
| --- | --- | --- |
| Unit / component | Jest + `jest-expo` + React Native Testing Library | `npm test`, locally and in CI |
| End-to-end (web) | Cypress | `npm run e2e`, locally only |
| Device | Manual checks on the S24 (Expo Go / APK) | Native-only behaviour (Keystore, share sheet, install, icon) |
| Static | `tsc --noEmit` | Locally and in CI |

- Jest keeps ignoring `/cypress/`; Cypress has its own `cypress/tsconfig.json`.
- CI (when added): `npm ci`, `tsc`, `npm test`. The Pages deploy workflow stays next to it.

## Alternatives considered

| Option | Why not |
| --- | --- |
| Android-only with device E2E (Detox / Maestro) | Does not meet the course requirement for a browser tool (C-8). |
| Separate web app | Two implementations of every feature; React Native Web already renders the same code. |
| `sessionStorage` for the web login | Logs out when the tab closes; DEC-013 asks to stay logged in until logout. |
| httpOnly cookie for the web session | Needs a server we don't have (static hosting on GitHub Pages). |
| Playwright | Also a browser tool, but Cypress is what the course names and is already set up. |
| Cleaning up test data with the Supabase service-role key | The secret key would live on the developer machine next to the tests (NFR-SEC-002); cleaning up through the app is enough. |
| Local Supabase (Docker) for E2E | More setup; DEC-014 chose the real project with test accounts. |
| E2E in GitHub Actions | DEC-015: local only (would also need test-account secrets in CI). |

## Consequences

- Every story keeps the web working for non-native features; development and review check the browser too (C-7).
- New files: `src/services/secureSessionStorage.web.ts`, `cypress/support` commands, new specs, `cypress.env.example.json`. New dev dependency: `start-server-and-test`. `.gitignore` gets `cypress.env.json`.
- Screens need stable `testID`s on the elements the E2E tests use.
- The developer creates the two E2E accounts once in Supabase and fills in `cypress.env.json`.
- On the web the login token is readable by scripts on the page (XSS risk). Accepted for a static app with React's escaping and no third-party scripts (NFR-SEC-003, risk R-9).
