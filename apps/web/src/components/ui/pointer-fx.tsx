"use client"

import { useEffect } from "react"
import { afterLoad } from "@/lib/after-load"

const MAX = 6

// Mouse-only touches, one delegated listener for the whole site. Cards with `lift` get a soft light that follows the
// pointer (--mx/--my, drawn in globals.css). Elements with [data-magnetic] lean up to 6 px towards the pointer while
// it is over them and settle back when it leaves. Nothing on touch screens or with reduced motion, and nothing
// before the page has loaded.
export function PointerFx() {
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let magnet: HTMLElement | null = null
    const release = () => {
      if (magnet) magnet.style.translate = ""
      magnet = null
    }
    const onMove = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null
      const card = target?.closest<HTMLElement>(".lift")
      if (card) {
        const box = card.getBoundingClientRect()
        card.style.setProperty("--mx", `${event.clientX - box.left}px`)
        card.style.setProperty("--my", `${event.clientY - box.top}px`)
      }
      const next = target?.closest<HTMLElement>("[data-magnetic]") ?? null
      if (next !== magnet) release()
      if (!next) return
      magnet = next
      const box = next.getBoundingClientRect()
      const dx = ((event.clientX - box.left) / box.width - 0.5) * 2
      const dy = ((event.clientY - box.top) / box.height - 0.5) * 2
      next.style.translate = `${(dx * MAX).toFixed(1)}px ${(dy * MAX * 0.6).toFixed(1)}px`
    }
    // Listens only once the page has loaded and the browser is idle.
    return afterLoad(() => {
      document.addEventListener("pointermove", onMove, { passive: true })
      document.addEventListener("pointerleave", release)
      return () => {
        document.removeEventListener("pointermove", onMove)
        document.removeEventListener("pointerleave", release)
        release()
      }
    })
  }, [])
  return null
}
