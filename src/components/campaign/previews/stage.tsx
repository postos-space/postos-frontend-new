"use client"

import * as React from "react"

import { cn } from "@/lib/cn"
import { PLATFORMS } from "@/lib/platforms"
import type { PlatformId } from "@/lib/types"

type Ghost = { surface: string; line: string; border: string; radius: number }

type Stage = {
  /** The network's own feed column width, so the preview is to scale. */
  width: number
  /** The feed's background. */
  canvas: string
  /** Faint neighbouring posts above and below; none for full-screen formats. */
  ghost: Ghost | null
}

const STAGES: Record<PlatformId, Stage> = {
  instagram: { width: 468, canvas: "#ffffff", ghost: { surface: "#ffffff", line: "#efefef", border: "transparent", radius: 0 } },
  linkedin: { width: 555, canvas: "#f4f2ee", ghost: { surface: "#ffffff", line: "#ebe9e5", border: "rgba(140,140,140,0.2)", radius: 8 } },
  facebook: { width: 500, canvas: "#f0f2f5", ghost: { surface: "#ffffff", line: "#e4e6eb", border: "rgba(0,0,0,0.08)", radius: 8 } },
  x: { width: 598, canvas: "#000000", ghost: { surface: "#000000", line: "#16181c", border: "#2f3336", radius: 0 } },
  tiktok: { width: 300, canvas: "#0b0b0b", ghost: null },
  youtube: { width: 560, canvas: "#0f0f0f", ghost: null },
}

/** The end of the post above, or the start of the post below, fading into the stage. */
function GhostPost({ edge, ghost }: { edge: "top" | "bottom"; ghost: Ghost }) {
  const top = edge === "top"
  return (
    <div
      aria-hidden
      className="pointer-events-none h-7 overflow-hidden"
      style={{ maskImage: `linear-gradient(${top ? "to top" : "to bottom"}, black 20%, transparent)` }}
    >
      <div
        className={cn("flex h-12 items-center gap-2 px-4", top ? "-mt-5 items-end pb-3" : "items-start pt-3")}
        style={{
          background: ghost.surface,
          border: `1px solid ${ghost.border}`,
          borderRadius: top ? `0 0 ${ghost.radius}px ${ghost.radius}px` : `${ghost.radius}px ${ghost.radius}px 0 0`,
        }}
      >
        {top ? (
          <>
            <span className="h-2.5 w-14 rounded-full" style={{ background: ghost.line }} />
            <span className="h-2.5 w-10 rounded-full" style={{ background: ghost.line }} />
            <span className="ml-auto h-2.5 w-8 rounded-full" style={{ background: ghost.line }} />
          </>
        ) : (
          <>
            <span className="size-8 shrink-0 rounded-full" style={{ background: ghost.line }} />
            <span className="mt-1.5 h-2.5 w-28 rounded-full" style={{ background: ghost.line }} />
          </>
        )}
      </div>
    </div>
  )
}

/**
 * The draft on its network's own feed, at that network's column width, between
 * faint neighbouring posts — so what you review is what followers will scroll past.
 */
export function FeedStage({ platform, children, className }: { platform: PlatformId; children: React.ReactNode; className?: string }) {
  const stage = STAGES[platform]
  return (
    <figure
      aria-label={`Preview in the ${PLATFORMS[platform].name} feed`}
      className={cn("overflow-hidden rounded-[14px] px-3 sm:px-6", !stage.ghost && "py-6", className)}
      style={{ background: stage.canvas }}
    >
      <div className="mx-auto w-full" style={{ maxWidth: stage.width }}>
        {stage.ghost ? <GhostPost edge="top" ghost={stage.ghost} /> : null}
        <div className={cn(stage.ghost && "py-3")}>{children}</div>
        {stage.ghost ? <GhostPost edge="bottom" ghost={stage.ghost} /> : null}
      </div>
    </figure>
  )
}
