import { CheckIcon, MinusIcon } from "lucide-react"

import type { PlanValue } from "@/lib/plans"
import { cn } from "@/lib/cn"

/** One cell of the plan comparison: a tick, a dash, or a limit. */
export function PlanValueCell({ value, className }: { value: PlanValue; className?: string }) {
  if (value === true) {
    return (
      <span className={cn("inline-flex", className)}>
        <CheckIcon className="size-4 text-ok" strokeWidth={2.2} aria-hidden />
        <span className="sr-only">Included</span>
      </span>
    )
  }
  if (value === false) {
    return (
      <span className={cn("inline-flex", className)}>
        <MinusIcon className="size-4 text-faint" aria-hidden />
        <span className="sr-only">Not included</span>
      </span>
    )
  }
  return <span className={cn("text-[13.5px] text-fg", className)}>{value}</span>
}
