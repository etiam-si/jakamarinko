# jakamarinko

Jaka Marinko's endurance coaching + lab testing platform (web now, Expo mobile later). Read before working:
- What we build and why: [docs/product.md](docs/product.md)
- How work is split between parallel agents, and your task file: [docs/plan/README.md](docs/plan/README.md), `docs/plan/tasks/`
- Content (texts, results, prices, photos): [docs/content/](docs/content/)
- Server, deploy, Postgres, backups: [infra/README.md](infra/README.md)

## Git (machine rules, no exceptions)
- **Never commit to, rebase, reset or push `main`.** `main` deploys production; it changes only by merging a PR from `development`.
- Work in your own Orca worktree on a branch from `development`, named `tNN-short-slug` after your task (e.g. `t07-booking-api`).
- Open a PR into **`development`** titled `[TNN] <what it does>`. Task agents never merge PRs.
- **The keeper** (the session the user works with, which hands out tasks) may merge PRs into `development` once their CI is green, and merge the `development → main` release PR once its CI is green, which deploys. Merge only through PRs, never by pushing. Granted by the user on 2026-12-24.
- Never skip git hooks. Never delete branches, worktrees or files with code in them.

## Your task
- Do only what your task file says. Stay inside the paths it **owns**. Touch shared ("hot") files only as `docs/plan/README.md` allows.
- If you need something another task owns, don't build it yourself: write it under "Blocked / needs" in your PR description and use a stub.
- Done = every acceptance criterion in your task file is checked off in the PR description, with how you verified it.

## Commands
```
pnpm install
pnpm dev                 # web + api with this worktree's ports and database (.env.local)
pnpm typecheck && pnpm test && pnpm build
pnpm e2e                 # Playwright
pnpm db:generate         # after schema changes (see migration rule in docs/plan/README.md)
```

## Rules for the code
- TypeScript strict, Zod at every boundary (API input, env, forms). Shared schemas live in `packages/api`.
- Every user-facing text in **English and Slovenian** via message files (`apps/web/messages/{en,sl}/<namespace>.json`). No hard-coded UI strings.
- Health data (heart rate, lab results, how someone feels) is GDPR special-category data: never log it, never send it anywhere without the consent the plan describes.
- Tests: Vitest for logic and API routes, Playwright for user flows. A bug fix comes with a test that failed before.
- Match the surrounding code: its comment density, naming and idioms. Small files, no speculative abstractions.
- UI follows [docs/design.md](docs/design.md): its buttons, forms, cards, badges, empty states and page layouts. One primary action per screen; public pages lead with a call to action, not paragraphs.

## Never
- Mention AI, artificial intelligence, models or similar in anything a customer can see: site, app, emails, ads, package names, SEO, error messages. Say "your plan", "your analysis". The only exception is the privacy policy (T17). Never claim the opposite either ("handwritten", "no software"), and never promise personal work from Jaka that the package doesn't include.
- Send generated output to a customer without the automatic rule check (`docs/product.md`, "Coaching engine"). Red flags stop the engine and alert the coach.
- Let generated text answer an athlete's message by itself. Messages are answered by a person.
- Mention or use anything about Jaka Torkar (old site's partner). He is not part of this project.
- Copy anything from the old Lovable site's design. Its texts are in `docs/content/` and that is all we take.
- Use the Strava API (its terms ban AI use; see docs/product.md).
