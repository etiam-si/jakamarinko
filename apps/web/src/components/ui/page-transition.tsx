"use client"

import { usePathname } from "next/navigation"
import { ViewTransition } from "react"

// The page under the header and above the footer, keyed by its path: on a client-side navigation the old page leaves
// and the new one arrives as a View Transition (globals.css, "page"), while the header and footer stay put. Browsers
// without the API, and reduced motion, simply swap the page.
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <ViewTransition key={pathname} enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  )
}
