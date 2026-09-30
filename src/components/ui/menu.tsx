"use client"

import * as React from "react"
import { Menu as Base } from "@base-ui/react/menu"
import { CheckIcon } from "lucide-react"

import { cn } from "@/lib/cn"
import { floatingSurface } from "./popover"

export const Menu = Base.Root
export const MenuTrigger = Base.Trigger
export const MenuRadioGroup = Base.RadioGroup

export function MenuContent({
  children,
  className,
  side = "bottom",
  align = "end",
}: {
  children: React.ReactNode
  className?: string
  side?: "top" | "bottom" | "left" | "right"
  align?: "start" | "center" | "end"
}) {
  return (
    <Base.Portal>
      <Base.Positioner side={side} align={align} sideOffset={6} className="z-50">
        <Base.Popup className={cn(floatingSurface, "min-w-48 p-1.5", className)}>{children}</Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  )
}

const itemClass =
  "flex w-full cursor-default items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-[13px] text-fg-soft outline-none select-none data-[highlighted]:bg-hover data-[highlighted]:text-fg data-[disabled]:pointer-events-none data-[disabled]:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted"

export function MenuItem({
  className,
  danger,
  ...props
}: React.ComponentProps<typeof Base.Item> & { danger?: boolean }) {
  return (
    <Base.Item
      className={cn(itemClass, danger && "text-bad data-[highlighted]:text-bad [&_svg]:text-bad", className)}
      {...props}
    />
  )
}

export function MenuRadioItem({
  children,
  className,
  ...props
}: React.ComponentProps<typeof Base.RadioItem>) {
  return (
    <Base.RadioItem className={cn(itemClass, "pr-8", className)} {...props}>
      {children}
      <Base.RadioItemIndicator className="absolute right-2.5">
        <CheckIcon className="text-accent!" />
      </Base.RadioItemIndicator>
    </Base.RadioItem>
  )
}

export function MenuSeparator() {
  return <Base.Separator className="my-1 h-px bg-edge" />
}

export function MenuLabel({ children }: { children: React.ReactNode }) {
  return <div className="px-2.5 pt-1.5 pb-1 text-[11px] tracking-[0.04em] text-faint">{children}</div>
}
