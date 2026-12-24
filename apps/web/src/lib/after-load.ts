// Runs `fn` once the page has loaded and the browser is idle, so decoration never competes with the first paint,
// hydration or the first input. Returns a cleanup that cancels it, or calls the cleanup `fn` returned.
export function afterLoad(fn: () => void | (() => void)): () => void {
  let cleanup: void | (() => void)
  let idle = 0
  let cancelled = false
  const run = () => {
    const schedule = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200))
    idle = schedule(() => {
      if (!cancelled) cleanup = fn()
    }, { timeout: 2000 })
  }
  if (document.readyState === "complete") run()
  else window.addEventListener("load", run, { once: true })
  return () => {
    cancelled = true
    window.removeEventListener("load", run)
    ;(window.cancelIdleCallback ?? window.clearTimeout)(idle)
    cleanup?.()
  }
}
