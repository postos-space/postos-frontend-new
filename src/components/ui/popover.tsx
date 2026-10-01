"use client"

import * as React from "react"
import { Popover as Base } from "@base-ui/react/popover"

import { cn } from "@/lib/cn"

export const Popover = Base.Root
export const PopoverTrigger = Base.Trigger
export const PopoverClose = Base.Close

export const floatingSurface =
  "z-50 rounded-2xl border border-edge-strong bg-raised text-fg shadow-[0_24px_60px_-12px_var(--app-shadow)] outline-none origin-[var(--transform-origin)] transition-[opacity,transform] duration-150 data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0"

export function PopoverContent({
  children,
  className,
  side = "bottom",
  align = "start",
  sideOffset = 8,
}: {
  children: React.ReactNode
  className?: string
  side?: "top" | "bottom" | "left" | "right"
  align?: "start" | "center" | "end"
  sideOffset?: number
}) {
  return (
    <Base.Portal>
      <Base.Positioner side={side} align={align} sideOffset={sideOffset} className="z-50">
        <Base.Popup className={cn(floatingSurface, className)}>{children}</Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  )
}
