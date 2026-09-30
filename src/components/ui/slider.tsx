"use client"

import { Slider as Base } from "@base-ui/react/slider"

export function Slider({
  value,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  "aria-label": ariaLabel,
}: {
  value: number
  onValueChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  "aria-label"?: string
}) {
  return (
    <Base.Root
      value={value}
      min={min}
      max={max}
      step={step}
      onValueChange={(next) => onValueChange(Array.isArray(next) ? next[0] : next)}
    >
      <Base.Control className="flex h-5 w-full items-center">
        <Base.Track className="h-1.5 w-full rounded-full bg-hover">
          <Base.Indicator className="rounded-full bg-accent" />
          <Base.Thumb
            aria-label={ariaLabel}
            className="size-4 rounded-full bg-white shadow-[0_0_0_4px_rgb(141_128_255/0.25)] outline-none focus-visible:shadow-[0_0_0_6px_rgb(141_128_255/0.4)]"
          />
        </Base.Track>
      </Base.Control>
    </Base.Root>
  )
}
