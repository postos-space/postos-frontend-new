"use client"

import * as React from "react"
import { Tooltip as Base } from "@base-ui/react/tooltip"

export const TooltipProvider = Base.Provider

/** Wraps a single element and shows `label` on hover/focus. */
export function Tip({
  label,
  children,
  side = "top",
}: {
  label: React.ReactNode
  children: React.ReactElement
  side?: "top" | "bottom" | "left" | "right"
}) {
  return (
    <Base.Root>
      <Base.Trigger render={children} />
      <Base.Portal>
        <Base.Positioner side={side} sideOffset={8} className="z-50">
          <Base.Popup className="max-w-64 rounded-lg border border-edge-strong bg-raised px-2.5 py-1.5 text-[12px] leading-snug text-fg-soft shadow-lg transition-opacity duration-150 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0">
            {label}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  )
}
