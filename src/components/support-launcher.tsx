"use client"

import * as React from "react"

import { cn } from "@/lib/cn"

/** The floating chat bubble. No chat backend yet, so it opens a short note. */
export function SupportLauncher() {
  const [open, setOpen] = React.useState(false)
  const panelId = React.useId()

  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      <div
        id={panelId}
        role="dialog"
        aria-label="Support"
        hidden={!open}
        className="animate-rise-in w-64 rounded-2xl bg-ink p-4 text-[13px] leading-relaxed text-white/80 shadow-[0_20px_50px_-15px_rgb(0_0_0/0.5)]"
      >
        <p className="font-medium text-white">Need a hand?</p>
        <p className="mt-1">Live support isn’t available yet.</p>
      </div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Close support" : "Open support"}
        className={cn(
          "flex size-[52px] items-center justify-center rounded-full bg-ink text-white shadow-[0_10px_30px_-8px_rgb(0_0_0/0.55)] ring-1 ring-white/10 transition-transform duration-200 hover:scale-105 active:scale-95",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        )}
      >
        <svg viewBox="0 0 28 28" className="size-6" aria-hidden>
          {/* A slightly extruded speech bubble, as in the reference. */}
          <path d="M6 7.5A2.5 2.5 0 0 1 8.5 5h13A2.5 2.5 0 0 1 24 7.5v9a2.5 2.5 0 0 1-2.5 2.5H13l-4.6 3.7a.6.6 0 0 1-1-.47V19A2.5 2.5 0 0 1 6 16.5v-9Z" fill="#9a9a9a" />
          <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h13A2.5 2.5 0 0 1 22 6.5v9a2.5 2.5 0 0 1-2.5 2.5H11l-4.6 3.7a.6.6 0 0 1-1-.47V18A2.5 2.5 0 0 1 4 15.5v-9Z" fill="white" />
        </svg>
      </button>
    </div>
  )
}
