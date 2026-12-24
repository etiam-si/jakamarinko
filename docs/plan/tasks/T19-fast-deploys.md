# T19 Fast deploys

**Goal:** a merge to `main` is live on jakamarinko.com in about 3 minutes instead of 15, and PR checks are faster, without deploying code that was never checked.

**Depends on:** the restored t4a deploy (PR #41). **Blocks:** nothing.

**Owns:** `.github/workflows/deploy.yml`, the "Deploy" section of `infra/README.md`, `Dockerfile` (CI speed only). Adds one `test.describe.configure` line to `apps/web/e2e/polish-site.spec.ts` (T18), because one file in one worker was most of the e2e time, and fixes a race in `apps/web/e2e/coach-booking.spec.ts` (T12) that sharding exposed.

## Build
1. **Push to `main`:** no e2e re-run. Check (typecheck, test) and the image build run side by side; deploy waits for both.
2. **Guard:** check fails unless the commit is the merge of a pull request whose head passed this workflow. A direct push or a merge before the PR went green deploys nothing.
3. **PRs:** build once and upload the web build; e2e downloads it and runs in 4 shards, each with its own Postgres. Playwright's browser is cached. A new push cancels the older run of the same PR.
4. **Images:** web, api and worker in one job, so the shared build stage is built and cached once (GHA layer cache).
5. **Keep:** "Still the newest main?", manual rollback with `tag`, the health wait.

## Acceptance criteria
- [ ] `actionlint .github/workflows/deploy.yml` passes.
- [ ] A PR run passes with 4 e2e shards that together run every test the single job ran (sum of the shards' counts = 281 tests).
- [ ] The PR check takes well under the old ~12 minutes (the PR description gives the measured time).
- [ ] On a push to `main`, the jobs are check and images in parallel, then deploy, and no job runs Playwright (read from the workflow; `main` is not pushed to test it).
- [ ] The guard finds the PR and its green run for an earlier merge commit on `main` (run the step's `gh api` calls by hand for `c403ec7`).
- [ ] A run by hand with `tag` still skips check and images and deploys that tag.
- [ ] `infra/README.md` describes the new flow.

## Out of scope
Self-hosted runners. Splitting slow e2e specs further. Changing the deploy step on the server.

## Needs from the user
Merge #41 first. After the first merge to `main` with this workflow, a look at the run to confirm the timing.
