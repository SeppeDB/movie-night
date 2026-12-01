# ADR006 — Testing with Jest (jest-expo) and React Native Testing Library

- **Status:** Accepted, partly superseded by [ADR008](ADR008-universal-app-web-and-cypress-e2e.md) (2026-12-01)
- **Date:** 2026-11-29
- **Work item:** `native-foundation` (applies to all following work items)
- **Traceability:** ADF development and testing agents ("tests for every non-trivial change"); course requirement 3 ("develop" and "test")

> **Superseded in part (2026-12-01):** Cypress is **not** removed; it is the end-to-end tool against the web build (C-8, NFR-TEST-001). The CI workflow is added *next to* the Pages deploy, not instead of it. Jest + React Native Testing Library and the manual device checks still apply. See ADR008 §6–7.

## Context

- The project has no unit or component test framework. The only automated test is a Cypress spec that targets the web build, which is retired (ADR001).
- ADF requires tests for every non-trivial change and a testing step that executes them.
- Logic introduced by this work item (session chunking, cache, offline errors, logout fallback) is well suited to fast automated tests; device behaviour (installing, Keystore, real connectivity) needs a manual check on a phone.

## Decision

| Level | Tool | Used for |
| --- | --- | --- |
| Unit | **Jest** with the **`jest-expo`** preset | Services, storage adapter, cache, stores; Supabase and native modules mocked |
| Component | **`@testing-library/react-native`** | Screens/components: offline banner, disabled actions, share behaviour |
| Static | `tsc --noEmit` | Type safety (existing) |
| Device | Manual test script on the Samsung Galaxy S24 (APK and Expo Go) | Install, stay logged in, offline mode, share sheet, icon/name |

- Tests live next to the code they test as `*.test.ts(x)`.
- `npm test` runs Jest; the testing agent records results in `test-results.md`.
- A GitHub Actions workflow (replacing the Pages deploy) runs `npm ci`, `npx tsc --noEmit` and `npm test` on pushes and pull requests.
- The web Cypress setup (`cypress/`, `cypress.config.js`, `cypress` dependency) is removed with the web build.

## Alternatives considered

| Option | Why not |
| --- | --- |
| Keep Cypress | Tests a website that no longer exists. |
| Detox / Maestro end-to-end on a device or emulator | Valuable later, but needs emulator or device infrastructure in CI; too heavy for now. Manual device checks cover the gap. |
| Vitest | Not the standard for React Native/Expo; `jest-expo` handles React Native transforms and Expo module mocks out of the box. |

## Consequences

- New dev dependencies: `jest`, `jest-expo`, `@testing-library/react-native`, `@types/jest`.
- Every following story includes its tests; the testing agent can run them headlessly.
- Device-only behaviour is verified manually and recorded as manual evidence.
