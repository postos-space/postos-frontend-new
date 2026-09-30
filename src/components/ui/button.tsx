import * as React from "react"
import Link from "next/link"

import { cn } from "@/lib/cn"

type Variant = "primary" | "secondary" | "ghost" | "outline" | "accent" | "danger"
type Size = "xs" | "sm" | "md" | "lg" | "icon" | "icon-sm"

const VARIANTS: Record<Variant, string> = {
  // White-on-black, like the reference's "Create".
  primary: "bg-fg text-bg hover:bg-fg/85",
  secondary: "bg-raised text-fg hover:bg-hover border border-edge",
  ghost: "text-fg-soft hover:bg-hover hover:text-fg",
  outline: "border border-edge-strong text-fg hover:bg-hover",
  accent: "bg-accent text-black hover:brightness-110",
  danger: "bg-bad/15 text-bad border border-bad/30 hover:bg-bad/25",
}

const SIZES: Record<Size, string> = {
  xs: "h-7 gap-1.5 rounded-lg px-2.5 text-[12px]",
  sm: "h-8 gap-1.5 rounded-[10px] px-3 text-[13px]",
  md: "h-10 gap-2 rounded-xl px-4 text-[14px]",
  lg: "h-12 gap-2.5 rounded-[14px] px-5 text-[15px]",
  icon: "size-10 rounded-xl",
  "icon-sm": "size-8 rounded-[10px]",
}

export function buttonClass({
  variant = "secondary",
  size = "md",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(
    "inline-flex shrink-0 items-center justify-center font-medium tracking-[0.01em] whitespace-nowrap transition-[background-color,color,border-color,transform,filter] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent [&_svg]:shrink-0",
    VARIANTS[variant],
    SIZES[size],
    className,
  )
}

export type ButtonProps = React.ComponentProps<"button"> & { variant?: Variant; size?: Size }

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass({ variant, size, className })} {...props} />
}

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: React.ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass({ variant, size, className })} {...props} />
}
