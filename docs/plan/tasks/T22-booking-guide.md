# T22 Guided, simpler booking

**Goal:** a first-time visitor who doesn't know lab-testing words books the right test without facing every option at once.

**Depends on:** T11 (booking flow), T13 (payment note), T06 (the emails the review step describes). **Blocks:** nothing.

**Owns:** `apps/web/src/components/booking/` (new: `guide.ts`, `about-service.tsx`), `apps/web/src/app/[locale]/(site)/booking/`, `apps/web/messages/{en,sl}/booking.json`. Touches the booking parts of `apps/web/e2e/booking.spec.ts` and `polish-header.spec.ts` (the service step now opens with the questions).

## Build
1. **Help me choose:** `/booking` without a service opens with three plain questions, one after the other: sport, what you want most, experience with lab tests (skipped for one-to-one training). The answers suggest **one** service from the catalog with a one-line why; "Continue with …" takes it to the date step, preselected. "I know what I want: show all" is always there; the list has "Not sure? Help me choose" back. No medical questions. The answers live in component state only: not in the URL, storage, the api or analytics. Only the suggested service id taken goes to the anonymous visit statistics (`booking_step`, `step: "guide"`).
2. **Mapping** in `guide.ts` (pure, Vitest): one-to-one → personal training; tested with us in the last 4 months and zones/faster → lactate retest; long race → long-distance bundle; how fit am I → VO₂max (first test) or Performance package; faster + running + tested before → runner bundle; tested before → VO₂max + lactate; otherwise → lactate profile. Anything the catalog doesn't offer falls back to the lactate profile, then to the first service offered.
3. **Plain words:** the suggested service and the service picked in the list show "What happens, how long, how to prepare" folded: the catalog's description, duration, preparation, what you get, and a one-line explanation of each term it uses (VO₂max, lactate and thresholds, training zones, FATmax, running economy, anthropometry).
4. **Fewer options at once:** the list shows the four common tests; the rest behind "Show N more" (opened when the preselected service is among them). The optional health note is folded behind "Add a note about your health".
5. **Progress:** the page lead says booking takes about 2 minutes; every step says what comes next; the review says nothing is booked until you confirm and lists what happens after: confirmation email with calendar invite and change/cancel link, the preparation email (lab tests), the reminder a day before, what to wear on the day.

## Acceptance criteria
- [ ] Vitest: every sport × goal × level combination suggests a service the catalog offers; the documented cases map as in Build 2; fallbacks work when a service isn't offered.
- [ ] Playwright, EN and SL at 375 px: answering the questions shows one suggestion; changing an answer changes it; "Continue with …" opens the date step with `?service=` of the suggestion; the flow completes to the review step with that service; the answers are not in the URL.
- [ ] Playwright, EN and SL: "show all" lists 4 services, "Show more" lists the rest, the picked one shows the plain-words explanation, Continue opens its date step.
- [ ] Playwright: the review step shows "What happens after you book".
- [ ] axe-core passes on the questions, the suggestion, the list and every later step.
- [ ] Every new text is in `en` and `sl` `booking.json` (`check-messages` passes in `pnpm build`); no customer-visible text mentions AI.
- [ ] Screenshots of each step at 390 px and desktop, in both languages.

## Out of scope
Changing the catalog, prices or the api. Colours (T20) and global motion (T21).

## Needs from the user
Jaka to check the suggestion rules (Build 2) and the term explanations.
