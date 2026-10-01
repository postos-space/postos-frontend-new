"use client"

import { Switch as Base } from "@base-ui/react/switch"

import { cn } from "@/lib/cn"

export function Switch({
  checked,
  onCheckedChange,
  className,
  ...props
}: {
  checked: boolean
  onCheckedChange: (value: boolean) => void
  className?: string
  "aria-label"?: string
  id?: string
}) {
  return (
    <Base.Root
      checked={checked}
      onCheckedChange={(value) => onCheckedChange(value)}
      className={cn(
        "relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full border border-edge-strong bg-hover p-[2px] transition-colors duration-200 data-[checked]:border-transparent data-[checked]:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        className,
      )}
      {...props}
    >
      <Base.Thumb className="size-4 rounded-full bg-white shadow transition-transform duration-200 data-[checked]:translate-x-4" />
    </Base.Root>
  )
}
