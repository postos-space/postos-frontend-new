import * as React from "react"
import { RotateCwIcon, TriangleAlertIcon } from "lucide-react"

import { cn } from "@/lib/cn"
import { canRetry, errorMessage } from "@/api/client"
import { Button } from "./button"

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn("inline-block size-5 animate-spin rounded-full border-2 border-edge-strong border-t-fg", className)}
    />
  )
}

/** Centred spinner with an optional line, for a page or panel that's loading. */
export function PageLoader({ label, className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex flex-1 flex-col items-center justify-center gap-3 py-24", className)}>
      <Spinner />
      {label ? <p className="text-[13px] text-muted">{label}</p> : null}
    </div>
  )
}

/** A shimmering placeholder block. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-2xl bg-raised", className)} />
}

/** A failed query, with a retry when one could help. */
export function ErrorState({
  error,
  title = "Couldn’t load this",
  onRetry,
  className,
}: {
  error: unknown
  title?: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 px-4 py-16 text-center", className)}>
      <TriangleAlertIcon className="size-6 text-warn" />
      <div>
        <p className="text-[15px] text-fg">{title}</p>
        <p className="mt-1 max-w-sm text-[13px] text-muted">{errorMessage(error)}</p>
      </div>
      {onRetry && canRetry(error) ? (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          <RotateCwIcon className="size-3.5" />
          Try again
        </Button>
      ) : null}
    </div>
  )
}
