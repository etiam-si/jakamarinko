# T23 Next.js security upgrade

**Goal:** production runs a Next.js version with no published security advisory. `next build` on 16.4.2 stops on the first run with `SecurityFatalError` (Next.js checks the npm advisory database), and a retry builds anyway, so the vulnerable version shipped. Move to the smallest release that fixes every advisory, without changing anything else.

**Depends on:** — (can run anytime). **Blocks:** release to `main`.

**Owns:** `apps/web/package.json` (the `next` version), `pnpm-lock.yaml`, `apps/web/next.config.ts` and code only where the upgrade forces a change.

**Hot files:** `apps/web/package.json`, `pnpm-lock.yaml` (on a lockfile conflict: take `development`'s lockfile, set `next` to the version below, run `pnpm install`).

## Advisories fixed
All moderate, all affect `next` `<= 16.4.4` and are fixed in **16.4.5**:

| Advisory | CVE | What |
|---|---|---|
| GHSA-mfr8-8qww-v76h | CVE-2026-119790 | Information disclosure across root params, `'use cache'` via `unstable_cache()` |
| GHSA-vc7v-qv4w-wrv8 | CVE-2026-119351 | Cache leak across root param values in nested `'use cache'` |
| GHSA-7qx7-33qx-rqx2 | CVE-2026-119347 | SVG rejection bypass in image optimization |
| GHSA-f3mh-rxg3-f5g2 | CVE-2026-119346 | HttpOnly cookie exposure through an internal header on Edge routes |
| GHSA-pc58-hwjq-p385 | CVE-2026-119348 | Cross-client response injection when forwarding fetched responses (self-hosted) |
| GHSA-rhh4-g77r-r9qj | CVE-2026-119349 | Cross-user cache disclosure with binary `use cache` arguments |
| GHSA-vvgp-ww4w-46vf | CVE-2026-119350 | Cache poisoning of shared fallback shells via placeholder route params |

## Build
1. Set `next` to exactly `16.4.5` in `apps/web/package.json` and run `pnpm install`. No other package pins Next.js (`@next/env` and `@next/swc-*` follow it); `next-intl` 4.14.9 and `better-auth` 1.7.12 accept `^16`, `next-themes` has no Next.js peer.
2. Read the release notes from 16.4.3 to 16.4.5 and fix anything that breaks this app's config (standalone output, `next-intl` plugin, rewrites, `proxy.ts`, `next/image`).
3. Run `pnpm audit --prod`. Fix high or critical advisories that are a lockfile-only update within the existing version ranges; list the rest in the PR.

## Acceptance criteria
- [ ] `pnpm --filter @jakamarinko/web exec next --version` prints `Next.js v16.4.5`, and `pnpm-lock.yaml` contains no `16.4.2`.
- [ ] The npm advisory endpoint returns no advisories for `next@16.4.5` (`POST https://registry.npmjs.org/-/npm/v1/security/advisories/bulk` with `{"next":["16.4.5"]}` returns `{}`).
- [ ] With `apps/web/.next` deleted, `pnpm build` passes on the first run and its output contains no `SecurityFatalError`.
- [ ] `pnpm audit --prod` reports no high or critical advisory.
- [ ] `pnpm typecheck && pnpm test` pass, and `pnpm e2e` passes.
- [ ] `docker build --target web .` builds, and the container answers `GET /en` with 200.

## Out of scope
Moving to Next.js 16.5 (a minor release with features this app doesn't need yet), and moderate or low advisories that need a direct dependency bump (listed in the PR instead).

## Needs from the user
Nothing.
