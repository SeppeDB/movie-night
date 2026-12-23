# ADR001 — Native Android app with Expo; retire the web build

- **Status:** Accepted, partly superseded by [ADR008](ADR008-universal-app-web-and-cypress-e2e.md) (2026-12-01)
- **Date:** 2026-11-29
- **Work item:** `native-foundation`
- **Traceability:** CAP-003, CAP-008, DEC-001, DEC-011, C-1, C-2

> **Superseded in part (2026-12-01):** decision 2 (remove web delivery) and decision 3 (web only for Storybook) no longer apply. The web/PWA build stays as a second delivery target for all non-native features, because end-to-end tests run in the browser (DEC-012). See ADR008. Decision 1 (Expo managed workflow, generated native projects) still applies.

## Context

Movie Night was built with Expo + Expo Router and shipped as a static web export (PWA) on GitHub Pages. The course now requires an actual mobile app; the web version is retired (DEC-001) and the website taken offline (DEC-011). Only Android is in scope (C-1).

## Decision

1. Keep **Expo (managed workflow)** with React Native and Expo Router as the app platform. Native Android projects are generated at build time from `app.json` (Continuous Native Generation); no `android/` folder is committed.
2. Remove web delivery:
   - remove `web.output: "static"`, `web.favicon` and `experiments.baseUrl` from `app.json`;
   - delete `app/+html.tsx`, `public/sw.js`, `public/manifest.json`;
   - delete `.github/workflows/deploy.yml` and unpublish GitHub Pages (repository setting);
   - remove browser-only APIs from app code (`window.*`, `navigator.*`).
3. Keep `react-native-web` and `react-dom` **only** because Storybook renders the primitives through them (`.storybook/main.ts` aliases `react-native` to `react-native-web`). They are no longer a delivery target.

## Alternatives considered

| Option | Why not |
| --- | --- |
| Bare React Native (no Expo) | Rebuild of routing, fonts, build tooling; no benefit for the course. |
| Keep web and app side by side | Rejected by DEC-001: every feature would need two implementations and two test passes. |
| Commit generated `android/` folder | Harder to keep in sync with `app.json`; only needed for custom native code, which we don't have. |

## Consequences

- One delivery target; all future features are native-only and may use native Expo modules.
- Screens, components, services and theme are reused unchanged where they don't touch browser APIs.
- Storybook keeps working in the browser as a component workbench, not as a product.
- The old URL stops working (accepted, DEC-011).
