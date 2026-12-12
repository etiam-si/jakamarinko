"use client"

import { useEffect, useRef } from "react"
import { afterLoad } from "@/lib/after-load"

// A lactate trace: flat through the easy zones, bending up past the thresholds.
const D = "M 0 132 C 180 131, 340 129, 480 124 S 700 110, 800 96 S 960 60, 1040 34 S 1140 8, 1200 2"
const SAMPLES = 120

// The home hero's living background: one thin lactate line that draws itself in under the hero once the page has
// loaded, with a soft area below it. On a desktop a dot rides the line under the pointer, like a chart cursor.
// Decoration only (aria-hidden), behind the text, never moving with reduced motion. The parent must be `relative`.
export function HeroTrace() {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = box.current
    const path = el?.querySelector<SVGPathElement>("[data-trace]")
    const cursor = el?.querySelector<HTMLElement>("[data-cursor]")
    const area = el?.parentElement
    if (!el || !path || !cursor || !area) return
    // The line draws in only after load, so its frames never compete with the page's first work (globals.css).
    const play = afterLoad(() => {
      el.dataset.play = "true"
    })
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return play
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return play
    // The line's height at each x, sampled on the first move (nothing runs at load).
    let points: DOMPoint[] | null = null
    let frame = 0
    const onMove = (event: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const box = el.getBoundingClientRect()
        const x = ((event.clientX - box.left) / box.width) * 1200
        if (!points) {
          const length = path.getTotalLength()
          points = Array.from({ length: SAMPLES + 1 }, (_, i) => path.getPointAtLength((i / SAMPLES) * length))
        }
        const point = points.reduce((best, p) => (Math.abs(p.x - x) < Math.abs(best.x - x) ? p : best))
        cursor.style.left = `${((point.x / 1200) * 100).toFixed(2)}%`
        cursor.style.top = `${((point.y / 140) * 100).toFixed(2)}%`
        cursor.dataset.on = "true"
      })
    }
    const onLeave = () => {
      cancelAnimationFrame(frame)
      cursor.dataset.on = "false"
    }
    // Listens only once the page has loaded and the browser is idle.
    const listen = afterLoad(() => {
      area.addEventListener("pointermove", onMove, { passive: true })
      area.addEventListener("pointerleave", onLeave)
      return () => {
        cancelAnimationFrame(frame)
        area.removeEventListener("pointermove", onMove)
        area.removeEventListener("pointerleave", onLeave)
      }
    })
    return () => {
      play()
      listen()
    }
  }, [])
  return (
    <div ref={box} aria-hidden data-hero-trace className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-40 md:h-56">
      <svg viewBox="0 0 1200 140" preserveAspectRatio="none" className="size-full overflow-visible">
        <defs>
          <linearGradient id="hero-trace-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--primary)" stopOpacity="0.12" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className="hero-trace-area" d={`${D} L 1200 140 L 0 140 Z`} fill="url(#hero-trace-fill)" />
        <path
          data-trace
          className="hero-trace-line stroke-primary"
          d={D}
          fill="none"
          strokeWidth={2}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          pathLength={1}
          strokeDasharray={1}
        />
      </svg>
      <span data-cursor data-on="false" className="hero-trace-cursor absolute size-3 -translate-1/2 rounded-full bg-signal" />
    </div>
  )
}
