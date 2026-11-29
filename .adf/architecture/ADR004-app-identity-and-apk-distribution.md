# ADR004 — App identity and APK distribution through EAS Build

- **Status:** Accepted
- **Date:** 2026-11-29
- **Work item:** `native-foundation`
- **Traceability:** CAP-006, CAP-007, BR-APP-002, BR-APP-003, DEC-002, C-5, NFR-SEC-002

## Context

- `app.json` still carries the course starter's identity (`slug: ucll-mobile-starter`, `scheme: ucllstarter`) and has no Android package name.
- The evaluator installs a downloadable APK (DEC-002).
- Future OAuth and email-verification flows (C-5) need a fixed app scheme to return into the app.
- Environment variables (`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`) live in a git-ignored `.env`; cloud builds don't see that file.

## Decision

### Identity (`app.json`)

| Setting | Value |
| --- | --- |
| `name` | `Movie Night` |
| `slug` | `movie-night` |
| `scheme` | `movienight` |
| `android.package` | `be.ucll.movienight` (confirmed by the developer; permanent once installed on phones) |
| `android.adaptiveIcon` | Foreground: the "M." mark on a transparent background with safe-zone padding; `backgroundColor: #0B0B0C` |
| `icon` | Existing Movie Night icon |
| `userInterfaceStyle` | `dark` |
| Splash screen | `expo-splash-screen` config plugin: Movie Night mark on `#0B0B0C` |

Icons move from `public/icons/` to `assets/` (the `public/` folder only served the web build).

### Builds

- Use **EAS Build** (Expo's cloud build service) with a `preview` profile in `eas.json` that produces an **APK** (`android.buildType: "apk"`, `distribution: "internal"`).
- The two `EXPO_PUBLIC_*` values are configured as **EAS environment variables** for the `preview` environment (they are public by design, NFR-SEC-002), so builds don't depend on the local `.env`.
- The resulting APK is attached to a **GitHub Release** of the repository; the README links to the latest release (stable link, no EAS login needed to download).
- Day-to-day development uses **Expo Go** on the developer's phone (`npx expo start`), as long as all modules used are available in Expo Go. Native modules from ADR002/ADR003 are.

## Alternatives considered

| Option | Why not |
| --- | --- |
| Local Gradle build (`npx expo run:android`) | Needs Android Studio, SDK and a Java toolchain on the developer's machine; EAS needs none of this. |
| Google Play (internal testing) | Requires a paid Play developer account and review; unnecessary for course evaluation. |
| Link to the EAS build page directly | Expo build links can expire and may require being logged in; a GitHub Release is permanent. |
| Expo Go for the evaluator | Rejected in DEC-002 (needs the developer's server or a published update and a matching Expo Go version). |

## Consequences

- The developer needs a free Expo account and `eas-cli` (run with `npx eas-cli`).
- New dependency: `expo-splash-screen`.
- The package name cannot be changed later without the app counting as a different app on phones.
- README must document: download link, "allow installing unknown apps", demo login (BR-APP-003).
