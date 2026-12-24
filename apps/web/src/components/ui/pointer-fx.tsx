"use client"

import { useEffect } from "react"
import { afterLoad } from "@/lib/after-load"

const MAX = 6
const SAMPLES = 120

// The hero trace's line height at each x, sampled once per line on the first move over it.
const samples = new WeakMap<SVGPathElement, DOMPoint[]>()
function pointsOf(path: SVGPathElement) {
  let points = samples.get(path)
  if (!points) {
    const length = path.getTotalLength()
    points = Array.from({ length: SAMPLES + 1 }, (_, i) => path.getPointAtLength((i / SAMPLES) * length))
    samples.set(path, points)
  }
  return points
}

// Once the page has loaded and the browser is idle, marks <html data-loaded> (the hero trace draws in then) and, with
// a mouse, starts the pointer touches, one delegated listener for the whole site:
// - cards with `lift` get a soft light that follows the pointer (--mx/--my, drawn in globals.css);
// - elements with [data-magnetic] lean up to 6 px towards the pointer and settle back when it leaves;
// - over a section with a hero trace, a dot rides the line under the pointer.
// No pointer touches on touch screens or with reduced motion.
export function PointerFx() {
  useEffect(() => {
    let magnet: HTMLElement | null = null
    let cursor: HTMLElement | null = null
    let frame = 0
    const release = () => {
      if (magnet) magnet.style.translate = ""
      magnet = null
    }
    const hide = () => {
      if (cursor) cursor.dataset.on = "false"
      cursor = null
    }
    const trace = (target: Element | null | undefined, x: number) => {
      const box = target?.closest("section")?.querySelector<HTMLElement>(":scope > [data-hero-trace]")
      const path = box?.querySelector<SVGPathElement>("[data-trace]")
      const dot = box?.querySelector<HTMLElement>("[data-cursor]")
      if (!box || !path || !dot) return hide()
      if (dot !== cursor) hide()
      cursor = dot
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const rect = box.getBoundingClientRect()
        const at = ((x - rect.left) / rect.width) * 1200
        const point = pointsOf(path).reduce((best, p) => (Math.abs(p.x - at) < Math.abs(best.x - at) ? p : best))
        dot.style.left = `${((point.x / 1200) * 100).toFixed(2)}%`
        dot.style.top = `${((point.y / 140) * 100).toFixed(2)}%`
        dot.dataset.on = "true"
      })
    }
    const onMove = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null
      const card = target?.closest<HTMLElement>(".lift")
      if (card) {
        const box = card.getBoundingClientRect()
        card.style.setProperty("--mx", `${event.clientX - box.left}px`)
        card.style.setProperty("--my", `${event.clientY - box.top}px`)
      }
      trace(target, event.clientX)
      const next = target?.closest<HTMLElement>("[data-magnetic]") ?? null
      if (next !== magnet) release()
      if (!next) return
      magnet = next
      const box = next.getBoundingClientRect()
      const dx = ((event.clientX - box.left) / box.width - 0.5) * 2
      const dy = ((event.clientY - box.top) / box.height - 0.5) * 2
      next.style.translate = `${(dx * MAX).toFixed(1)}px ${(dy * MAX * 0.6).toFixed(1)}px`
    }
    const onLeave = () => {
      release()
      hide()
    }
    return afterLoad(() => {
      document.documentElement.dataset.loaded = "true"
      if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
      document.addEventListener("pointermove", onMove, { passive: true })
      document.documentElement.addEventListener("pointerleave", onLeave)
      return () => {
        cancelAnimationFrame(frame)
        document.removeEventListener("pointermove", onMove)
        document.documentElement.removeEventListener("pointerleave", onLeave)
        onLeave()
      }
    })
  }, [])
  return null
}
