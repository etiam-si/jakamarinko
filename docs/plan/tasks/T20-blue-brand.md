# T20 Blue brand palette

**Goal:** move the brand from spruce green to blue: navy ink for weight, a vivid cobalt for actions, the orange signal as the one accent. Crisp, modern, a 2026 sports-science look. Colours only: no layout, text or motion changes.

**Depends on:** T01, T18 (merged). **Runs next to:** T21 (motion; owns the motion parts of `globals.css` and `components/ui/reveal.tsx`), T22 (booking flow components).

**Owns:** the colour tokens in `apps/web/src/styles/theme.css` (light and dark), colour values in `components/site/og-image.tsx`, `packages/email/src/theme.ts`, `apps/web/public/brand/` (SVGs, PNGs, `site.webmanifest`), `apps/web/public/favicon.ico` and `apple-touch-icon.png`, the viewport `themeColor`, the colour sections of `docs/design.md` and `docs/brand.md`.

## Build
1. New tokens for both themes: primary, primary-deep, secondary, muted, accent, border, input, ring, background (cool neutral, no green cast), photo tint (blue duotone), info (apart from the new primary), charts, sidebar, shadows.
2. Replace hard-coded greens and spruce references: link previews, emails, browser theme colour, manifest, logo SVG fills and the PNGs made from them, comments.
3. Training zones stay as they are (still colour-blind safe and apart from the new primary in charts).
4. `docs/design.md` gets a Colour section with the palette and why; `docs/brand.md` loses spruce.

## Acceptance criteria
- [ ] `grep -rniE "spruce|#15493f|#0c3029|#e3eae7|#5cc2a8"` finds nothing in `apps/web/src`, `apps/web/public/brand` and `packages/email/src` (booking comments excepted while T22 owns them).
- [ ] Every text/background pair in `tokens.ts` meets WCAG AA (4.5:1) in both themes, and zone and chart colours stay apart under deuteranopia: `pnpm test` (`src/styles/theme.test.ts`).
- [ ] The PNG brand assets (favicons, apple-touch and PWA icons, `og-base.png`, `email-logo.png`) are re-exported in the new ink and paper, at the same sizes and formats.
- [ ] Light text on the light `primary-deep` surface (phone menu, sign-in panel) is at least 4.5:1.
- [ ] `pnpm typecheck && pnpm test && pnpm build` pass.
- [ ] The e2e public-site and axe specs pass (`pnpm e2e`).
- [ ] Before and after screenshots (1440 and 390 px, light and forced dark) of home, lab, coaching, booking step 1 and sign-in on a `t20-screenshots` branch, linked from the PR.
- [ ] No layout, text or motion changes (the diff touches colour values and colour comments only).

## Out of scope
Motion (T21), booking flow structure (T22), new components, new texts.

## Needs from the user
Approval of the palette from the screenshots.
