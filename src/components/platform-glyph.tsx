import { cn } from "@/lib/cn"

import { PLATFORMS } from "@/lib/platforms"
import type { PlatformId } from "@/lib/types"

/**
 * Monochrome platform marks. X / LinkedIn / Facebook / YouTube use their real
 * outlines; the rest are drawn from primitives that match the brand's shape
 * language (Instagram really is a rounded square + circle + dot).
 */
function Glyph({ id }: { id: PlatformId }) {
  switch (id) {
    case "x":
      return (
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
      )
    case "linkedin":
      return (
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286ZM5.337 7.433a2.063 2.063 0 1 1 0-4.126 2.063 2.063 0 0 1 0 4.126Zm1.782 13.019H3.555V9h3.564v11.452ZM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003Z" />
      )
    case "facebook":
      return (
        <path d="M24 12.073C24 5.446 18.627 0 12 0S0 5.446 0 12.073C0 18.062 4.388 23.027 10.125 23.927v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
      )
    case "youtube":
      return (
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
      )
    case "instagram":
      return (
        <>
          <rect
            x="2.6"
            y="2.6"
            width="18.8"
            height="18.8"
            rx="5.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <circle
            cx="12"
            cy="12"
            r="4.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
          />
          <circle cx="17.4" cy="6.7" r="1.35" />
        </>
      )
    case "tiktok":
      return (
        <>
          <path
            d="M14.2 3v9.9a3.4 3.4 0 1 1-3.4-3.4c.3 0 .7 0 1 .1"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14.2 3c.3 2.6 2.2 4.4 4.9 4.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </>
      )
  }
}

export function PlatformGlyph({
  platform,
  className,
}: {
  platform: PlatformId
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={cn("size-4 shrink-0", className)}
    >
      <Glyph id={platform} />
    </svg>
  )
}

/** Rounded tile with the platform's brand colour behind the glyph. */
export function PlatformTile({
  platform,
  className,
  glyphClassName,
}: {
  platform: PlatformId
  className?: string
  glyphClassName?: string
}) {
  const meta = PLATFORMS[platform]
  return (
    <span
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-lg text-white ring-1 ring-white/10",
        className
      )}
      style={{ backgroundColor: meta.color }}
      title={meta.name}
    >
      <PlatformGlyph platform={platform} className={cn("size-4", glyphClassName)} />
    </span>
  )
}
