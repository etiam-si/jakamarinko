import { type Browser, expect, type Page, test } from "@playwright/test";
import { serializeConsent } from "../src/lib/consent";

// T21 (docs/plan/tasks/T21-motion-speed.md): page transitions, scroll-driven motion, the living hero,
// micro-interactions, reduced motion and no layout shift from any of it.

const consentCookie = (baseURL: string) => ({
  name: "jm_consent",
  value: encodeURIComponent(serializeConsent({ analytics: false, marketing: false })),
  url: baseURL,
});

async function open(browser: Browser, baseURL: string, width: number, motion: "reduce" | "no-preference") {
  const context = await browser.newContext({
    baseURL,
    viewport: { width, height: width < 700 ? 844 : 900 },
    reducedMotion: motion,
  });
  await context.addCookies([consentCookie(baseURL)]);
  const page = await context.newPage();
  // Counts the View Transitions the page starts (React calls document.startViewTransition on a navigation), and once
  // each one's pseudo-elements exist (`ready`), records which groups it animates.
  await page.addInitScript(() => {
    const w = window as unknown as { __vt: number; __vtGroups: string[] };
    w.__vt = 0;
    w.__vtGroups = [];
    const start = document.startViewTransition?.bind(document);
    if (!start) return;
    document.startViewTransition = ((arg: Parameters<typeof start>[0]) => {
      w.__vt++;
      const transition = start(arg);
      void transition.ready.then(() => {
        for (const a of document.getAnimations()) {
          const pseudo = (a.effect as KeyframeEffect | null)?.pseudoElement;
          if (pseudo?.startsWith("::view-transition-group")) w.__vtGroups.push(pseudo);
        }
      }, () => {});
      return transition;
    }) as typeof document.startViewTransition;
  });
  return { context, page };
}

const transitions = (page: Page) => page.evaluate(() => (window as unknown as { __vt: number }).__vt);
const groups = (page: Page) => page.evaluate(() => (window as unknown as { __vtGroups: string[] }).__vtGroups);
// A client-side navigation (and so a View Transition, and a morph that needs the new page in the same commit) only
// happens once the page has hydrated and the target is prefetched. Link prefetches only after hydration, so the
// finished prefetch of `pathname` proves both. Call before goto: the header's links prefetch right after load.
const prefetched = (page: Page, pathname: string) =>
  page.waitForResponse((r) => new URL(r.url()).pathname === pathname && !!r.request().headers()["rsc"], { timeout: 20_000 });
// Running animations that take real time (reduced motion turns every CSS one into a 0.01 ms jump to its end).
const longAnimations = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => a.playState === "running" && Number(a.effect?.getComputedTiming().duration ?? 0) > 1)
      .map((a) => (a as CSSAnimation).animationName ?? String(a.effect?.getComputedTiming().duration)),
  );
const running = (page: Page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);

test.describe("motion", () => {
  test("page transition: a nav click runs a View Transition, the header stays its own layer, the nav line moves", async ({ browser, baseURL }) => {
    const { context, page } = await open(browser, baseURL!, 1440, "no-preference");
    const ready = prefetched(page, "/en/coaching");
    await page.goto("/en/lab");
    await ready;
    await expect(page.locator("header nav [aria-current=page] [data-nav-current]")).toHaveCount(1);
    expect(await page.locator("header[data-scrolled]").evaluate((el) => getComputedStyle(el).viewTransitionName)).toBe("site-header");
    await page.locator("header nav").getByRole("link", { name: "Coaching" }).click();
    await expect(page).toHaveURL(/\/en\/coaching$/);
    expect(await transitions(page)).toBeGreaterThanOrEqual(1);
    await expect(page.locator('header nav a[href="/en/coaching"] [data-nav-current]')).toHaveCount(1);
    await context.close();
  });

  test("home card opens into its page with a shared-element morph", async ({ browser, baseURL }) => {
    const { context, page } = await open(browser, baseURL!, 1440, "no-preference");
    const ready = prefetched(page, "/en/lab");
    await page.goto("/en");
    await ready;
    const link = page.locator('main a[href="/en/lab"][data-cta="secondary"]').first();
    await link.scrollIntoViewIfNeeded();
    // A prefetch can come in several requests (route tree, then segments). The pair only forms if the whole lab page is
    // in the cache, so the click waits until the network has gone quiet.
    await page.waitForLoadState("networkidle");
    await link.click();
    await expect(page).toHaveURL(/\/en\/lab$/);
    await expect.poll(() => groups(page)).toContain("::view-transition-group(lab-hero)");
    await context.close();
  });

  test("hero trace draws in, cards and lists use scroll-driven reveals, the header shows reading progress", async ({ browser, baseURL }) => {
    const { context, page } = await open(browser, baseURL!, 1440, "no-preference");
    await page.goto("/en");
    const trace = page.locator("[data-hero-trace] path.hero-trace-line");
    await expect(trace).toHaveCount(1);
    // It draws once the page has loaded and the browser is idle, never during the first work.
    await expect(page.locator("html")).toHaveAttribute("data-loaded", "true");
    expect(await trace.evaluate((el) => getComputedStyle(el).animationName)).toBe("draw");
    const supported = await page.evaluate(() => CSS.supports("animation-timeline: view()"));
    expect(supported, "Chromium has scroll-driven animations").toBe(true);
    const item = page.locator("main [data-reveal-item]").first();
    expect(await item.evaluate((el) => getComputedStyle(el).animationName)).toBe("item-in");
    expect(await page.locator("[data-parallax]").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("parallax");
    expect(await page.locator("[data-scroll-progress]").evaluate((el) => getComputedStyle(el).animationName)).toBe("progress");
    // Scrolled into view, an item ends fully in place.
    await item.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await expect.poll(() => item.evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1);
    await context.close();
  });

  test("hero trace follows the pointer on desktop; the hero CTA leans towards it", async ({ browser, baseURL }) => {
    const { context, page } = await open(browser, baseURL!, 1440, "no-preference");
    await page.goto("/en");
    const cta = page.locator('main [data-cta="primary"]');
    const box = (await cta.boundingBox())!;
    // The listeners attach after hydration (and after load): keep moving until they answer.
    let nudge = 0;
    await expect
      .poll(async () => {
        await page.mouse.move(box.x + box.width - 4 - (nudge++ % 2), box.y + box.height / 2);
        return cta.evaluate((el) => el.style.translate);
      })
      .not.toBe("");
    await expect(page.locator("[data-hero-trace] [data-cursor]")).toHaveAttribute("data-on", "true");
    await page.mouse.move(5, 5);
    await expect.poll(() => cta.evaluate((el) => el.style.translate)).toBe("");
    await context.close();
  });

  test("hovering a lift card moves its light to the pointer", async ({ browser, baseURL }) => {
    const { context, page } = await open(browser, baseURL!, 1440, "no-preference");
    await page.goto("/en/lab");
    const card = page.locator('[data-card="test"].lift').first();
    await card.scrollIntoViewIfNeeded();
    const box = (await card.boundingBox())!;
    let nudge = 0;
    await expect
      .poll(async () => {
        await page.mouse.move(box.x + 40 + (nudge++ % 2) * 0.01, box.y + 30);
        return card.evaluate((el) => el.style.getPropertyValue("--mx"));
      })
      .toMatch(/^40(\.\d+)?px$/);
    await context.close();
  });
});

test.describe("reduced motion", () => {
  for (const width of [390, 1440]) {
    test(`reduced motion at ${width} px: nothing runs, no scroll-driven animation, a navigation swaps instantly`, async ({ browser, baseURL }) => {
      const { context, page } = await open(browser, baseURL!, width, "reduce");
      for (const path of ["/en", "/en/lab", "/en/coaching"]) {
        await page.goto(path, { waitUntil: "load" });
        // Also after the work deferred until load (html[data-loaded]), e.g. the hero trace.
        await expect(page.locator("html")).toHaveAttribute("data-loaded", "true");
        await page.waitForTimeout(500);
        expect(await running(page), path).toBe(0);
        expect(await page.locator("main [data-reveal-item]").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
        for (const el of await page.locator("[data-parallax]").all()) expect(await el.evaluate((e) => getComputedStyle(e).animationName)).toBe("none");
        // A scroll and a hover start nothing either.
        await page.mouse.move(width / 2, 300);
        await page.evaluate(() => window.scrollTo(0, 1200));
        await page.waitForTimeout(500);
        expect(await running(page), `${path} after scrolling`).toBe(0);
      }
      if (width === 1440) {
        await page.goto("/en/lab");
        await page.locator("header nav").getByRole("link", { name: "Coaching" }).click();
        await expect(page).toHaveURL(/\/en\/coaching$/);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        // No animation with real duration ever starts: everything left is a 0.01 ms end-state jump.
        expect(await longAnimations(page)).toEqual([]);
        // And those are gone within the next frames (a loaded machine can catch one mid-frame).
        await expect.poll(() => running(page), { timeout: 1000 }).toBe(0);
        expect(await page.locator('main [data-cta="primary"]').evaluate((el) => el.style.translate)).toBe("");
      }
      await context.close();
    });
  }

  test("keyboard focus is still visible with and without motion", async ({ browser, baseURL }) => {
    for (const motion of ["reduce", "no-preference"] as const) {
      const { context, page } = await open(browser, baseURL!, 1440, motion);
      await page.goto("/en");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      await page.waitForTimeout(400);
      const outline = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const style = getComputedStyle(el);
        return { width: style.outlineWidth, style: style.outlineStyle, shadow: style.boxShadow };
      });
      expect(outline.style !== "none" || outline.shadow !== "none", motion).toBe(true);
      await context.close();
    }
  });
});

test.describe("speed", () => {
  test("no layout shift from the motion on home at 390 and 1440 px (scrolling included)", async ({ browser, baseURL }) => {
    for (const width of [390, 1440]) {
      const { context, page } = await open(browser, baseURL!, width, "no-preference");
      await page.addInitScript(() => {
        const w = window as unknown as { __cls: number };
        w.__cls = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
            if (!entry.hadRecentInput) w.__cls += entry.value;
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await page.goto("/en", { waitUntil: "load" });
      await page.waitForTimeout(1500);
      await page.evaluate(async () => {
        for (let y = 0; y < 3000; y += 300) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 60));
        }
      });
      const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
      expect(cls, `${width} px`).toBeLessThanOrEqual(0.02);
      await context.close();
    }
  });

  test("photos are served as AVIF and public files carry long cache headers", async ({ request, page }) => {
    await page.goto("/en");
    const src = await page.locator("main img").first().evaluate((img: HTMLImageElement) => img.currentSrc);
    const image = await request.get(src, { headers: { Accept: "image/avif,image/webp,*/*" } });
    expect(image.headers()["content-type"]).toBe("image/avif");
    const logo = await request.get("/brand/icon.svg");
    expect(logo.headers()["cache-control"]).toContain("max-age=86400");
  });
});
