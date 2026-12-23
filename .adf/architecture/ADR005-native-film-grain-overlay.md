# ADR005 — Film grain as a tiled image overlay

- **Status:** Accepted
- **Date:** 2026-11-29
- **Work item:** `native-foundation`
- **Traceability:** CAP-003, NFR-USAB-002, DEC-008

> **Amended (2026-12-01):** `app/+html.tsx` is not removed (ADR008). `GrainOverlay` also renders in the browser through React Native Web, so the old CSS grain in `+html.tsx` is removed to avoid a double grain. See ADR008 §4.
>
> **Corrected (2026-12-23):** `pointerEvents: "none"` goes on a full-screen `View` around the `Image`, not on the `Image` itself. Android only honours it on a `View`; on the `Image` the overlay swallowed every tap in the app.

## Context

The film grain was a CSS `body::after` layer with an SVG noise filter in `app/+html.tsx`. That file is web-only and is removed (ADR001). The grain must be recreated natively (DEC-008).

## Decision

- Generate a small seamless **noise texture PNG** (e.g. 128 × 128, grey noise with transparency) as a static asset in `assets/`.
- Render it once in the root layout as a full-screen `Image` with `resizeMode="repeat"`, absolutely positioned above all content, `pointerEvents: 'none'`, and low opacity (~0.06–0.08, tuned visually against the current website).
- Modals (bottom sheets, dialogs, menus) render in their own native window and are not covered by the overlay; their surfaces are plain, which matches how the website looked behind overlays.

## Alternatives considered

| Option | Why not |
| --- | --- |
| SVG noise filter via `react-native-svg` | `feTurbulence` filters are not supported by react-native-svg; would need a new dependency anyway. |
| Shader / Skia noise (`@shopify/react-native-skia`) | Large dependency for a decorative effect. |
| Pre-baked grain inside every background colour | Not possible with solid `backgroundColor` styles. |

## Consequences

- No new dependency; one small image asset.
- A full-screen overlay that ignores touches; must be verified not to block taps (`pointerEvents: 'none'`) and not to tint text noticeably.
