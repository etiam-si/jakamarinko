# T21 PRD: Motion and instant navigation

**Status:** in progress (branch `t21-motion-speed`)
**Depends on:** T18 (merged). **Runs next to:** T20 (palette green → blue in `theme.css` colour tokens) and T22 (booking
flow). **Ships as:** one PR `t21-motion-speed → development`.

## 1. Introduction

The owner says the site "looks like 2020". They want a 2026 feel: noticeable, premium motion, and clicks that feel
instant. Direction chosen: premium and clearly animated, never gimmicky. Until now motion was deliberately minimal (hero
rise, a triggered scroll reveal, chart lines drawing). This task adds page transitions, scroll-driven motion, a living
hero and refined micro-interactions, all with native platform features, and keeps speed and reduced motion intact.

## 2. Goals

- Moving between public pages feels like one continuous app: the header stays, the page changes smoothly, and shared
  elements travel to their new place.
- Scrolling has depth (parallax, items arriving, reading progress) without anything half faded while it is read.
- The home hero feels alive on load and responds to the pointer on a desktop.
- Speed does not drop; nothing moves for visitors who ask for reduced motion.

## 3. User stories

Tags: `[e2e]` Playwright in `apps/web/e2e/motion-speed.spec.ts`; `[measured]` Lighthouse; `[visual]` recordings.

### US-001: Page transitions
- [e2e] On `/en/lab` at 1440 px, clicking the header's `Coaching` link starts a View Transition
  (`document.startViewTransition` called at least once) and lands on `/en/coaching`.
- [e2e] The site header has computed `view-transition-name: site-header` (it stays still during the transition).
- [e2e] The current nav link carries one `[data-nav-current]` line before and after (a shared element that moves).
- [e2e] On `/en`, following the "Lab tests" card's link runs a `::view-transition-group(lab-hero)` animation (the card
  morphs into the lab hero card).

### US-002: Scroll-driven motion
- [e2e] Where `CSS.supports("animation-timeline: view()")`: the first `main [data-reveal-item]` on `/en` has
  `animation-name: item-in`, the first `[data-parallax]` has `parallax`, `[data-scroll-progress]` has `progress`.
- [e2e] A `data-reveal-item` scrolled to the middle of the screen reaches computed `opacity: 1`.
- [e2e] The T18 reveal criteria (`polish-site.spec.ts` "motion") still pass: sections stay IntersectionObserver
  triggered, and that is also the fallback without `animation-timeline`.

### US-003: Living hero
- [e2e] `/en` renders one `[data-hero-trace] path.hero-trace-line` with a running draw animation.
- [e2e] At 1440 px, moving the mouse over the hero sets the trace cursor `data-on="true"`.

### US-004: Micro-interactions
- [e2e] At 1440 px, hovering the hero's primary CTA sets an inline `translate` on it (magnetic), cleared again when the
  pointer leaves.
- [e2e] Hovering a `.lift` test card on `/en/lab` sets its `--mx` to the pointer's offset (the light follows).
- [e2e] Keyboard focus shows an outline (`outline-style` ≠ `none` or a box shadow) with and without reduced motion.
- Every `<details>` slides open (where `interpolate-size` exists); the primary button sweeps light on hover (mouse only).

### US-005: Reduced motion
- [e2e] With `reducedMotion: 'reduce'` at 390 and 1440 px on `/en`, `/en/lab`, `/en/coaching`: 0 running animations
  500 ms after load and again 500 ms after a hover and a scroll; no scroll-driven animation on items or photos.
- [e2e] After a nav click with reduced motion, 0 running animations after 300 ms, and the magnetic CTA has no offset.

### US-006: Speed
- [e2e] Home at 390 and 1440 px: CLS ≤ 0.02 from load through scrolling 3000 px.
- [e2e] A hero photo requested with `Accept: image/avif` comes back as `image/avif`; `/brand/*` answers with
  `Cache-Control` `max-age=86400` (Cloudflare keeps it a week via `s-maxage`).
- [measured] Lighthouse 12, mobile preset, production builds, alternating runs, medians for `/en` and `/en/lab`:
  LCP ≤ baseline + 0.2 s, CLS ≤ 0.02 change; Performance and TBT reported in the PR next to the baseline.
- [measured] Public page client JS (gzipped, all scripts on `/en`) grows by ≤ 3 kB; no new dependency.

### US-007: Evidence
- [visual] Screen recordings of the home scroll and a page transition at 390 and 1440 px on branch `t21-screenshots`,
  linked in the PR.

## 4. Non-goals
- No colour changes (T20), no booking flow changes (T22), no new texts or layout changes beyond what motion needs.
- No animation library.

## 5. Suite gates
- [ ] `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm e2e` pass.
