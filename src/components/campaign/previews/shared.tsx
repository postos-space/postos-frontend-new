"use client"

import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { formatDistanceToNowStrict, format } from "date-fns"

import { cn } from "@/lib/cn"
import { displayTag, normalizeTags } from "@/lib/hashtags"
import { initials } from "@/lib/format"
import type { UiStatus } from "@/lib/posts"
import type { PlatformId, Ratio } from "@/lib/types"

/** One platform variant of a post, as the previews need it. */
export type PreviewPost = {
  id: string
  platform: PlatformId
  body: string
  status: UiStatus
  scheduledAt: string | null
  publishedAt: string | null
}

/** An uploaded image attached to the variant. */
export type PreviewMedia = { id: string; url: string; width: number | null; height: number | null }

export type PreviewProps = {
  post: PreviewPost
  assets: PreviewMedia[]
  /** The connected account the variant publishes as. */
  accountName?: string
  brandName: string
}

/** The system UI stack every network actually renders in. */
export const NATIVE_FONT: React.CSSProperties = {
  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  letterSpacing: "normal",
}

export function identity({ accountName, brandName }: PreviewProps) {
  const name = accountName || brandName || "Your brand"
  const handle = name.toLowerCase().replace(/[^a-z0-9]+/g, "")
  // Hashtags are part of the copy the API returns, so none are added here.
  return { name, handle, initials: initials(name) || "B", label: brandName.split(" ")[0] || "Brand", tags: normalizeTags([]) }
}

/** "2h" once published, the slot when queued, "Draft" otherwise. */
export function when(post: PreviewPost, style: "short" | "long" = "short") {
  if (post.status === "published" && post.publishedAt) {
    const distance = formatDistanceToNowStrict(new Date(post.publishedAt))
    if (style === "long") return `${distance} ago`
    const [value, unit] = distance.split(" ")
    return `${value}${unit.startsWith("mo") ? "mo" : unit[0]}`
  }
  if (post.scheduledAt) return `Scheduled · ${format(new Date(post.scheduledAt), "d MMM, HH:mm")}`
  return "Draft"
}

type Engagement = { likes: number; comments: number; reposts: number; views: number }

/** Engagement counts. The API doesn't report them yet, so previews show none. */
export function stats(): Engagement | null {
  return null
}

export function count(value: number) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value)
}

export function Avatar({
  name,
  size = 40,
  className,
  square = false,
}: {
  name: string
  size?: number
  className?: string
  square?: boolean
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center font-semibold text-white select-none",
        square ? "rounded-md" : "rounded-full",
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.36),
        background: "linear-gradient(135deg, #8d5cff 0%, #f28a7a 100%)",
      }}
    >
      {initials(name) || "B"}
    </span>
  )
}

export function VerifiedBadge({ className, color = "#1d9bf0" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 22 22" aria-label="Verified" className={cn("size-[17px] shrink-0", className)}>
      <path
        fill={color}
        d="M20.4 11c0-1.3-.8-2.5-2-3 .4-1.2.1-2.6-.8-3.5-.9-.9-2.3-1.2-3.5-.8-.5-1.2-1.7-2-3-2s-2.5.8-3 2c-1.2-.4-2.6-.1-3.5.8-.9.9-1.2 2.3-.8 3.5-1.2.5-2 1.7-2 3s.8 2.5 2 3c-.4 1.2-.1 2.6.8 3.5.9.9 2.3 1.2 3.5.8.5 1.2 1.7 2 3 2s2.5-.8 3-2c1.2.4 2.6.1 3.5-.8.9-.9 1.2-2.3.8-3.5 1.2-.5 2-1.7 2-3Z"
      />
      <path fill="#fff" d="m9.6 14.9-3.2-3.2 1.3-1.3 1.9 1.9 4.9-4.9 1.3 1.3z" />
    </svg>
  )
}

/* -------------------------------------------------------------------------- */
/*  Editing in place                                                           */
/* -------------------------------------------------------------------------- */

type EditState = {
  editing: boolean
  value: string
  onChange: (value: string) => void
}

const EditContext = React.createContext<EditState>({ editing: false, value: "", onChange: () => {} })

/** Provided by the post card: while editing, previews render their copy as editable. */
export const PreviewEditProvider = EditContext.Provider

export function useEdit() {
  return React.useContext(EditContext)
}

/** The copy to show: the live draft while editing, the saved body otherwise. */
export function useBodyText(post: PreviewPost) {
  const edit = useEdit()
  return edit.editing ? edit.value : post.body
}

/**
 * A textarea that takes on the surrounding type exactly — font, size, colour,
 * line height — so editing happens inside the preview rather than in a form.
 */
export function EditableText({
  value,
  onChange,
  label,
  caret,
  autoFocus,
  className,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  label: string
  /** Caret and outline colour, usually the network's link colour. */
  caret: string
  autoFocus?: boolean
  className?: string
  placeholder?: string
}) {
  const ref = React.useRef<HTMLTextAreaElement>(null)

  React.useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    node.style.height = "0px"
    node.style.height = `${node.scrollHeight}px`
  }, [value])

  React.useEffect(() => {
    const node = ref.current
    if (!autoFocus || !node) return
    node.focus({ preventScroll: true })
    node.setSelectionRange(node.value.length, node.value.length)
  }, [autoFocus])

  return (
    <textarea
      ref={ref}
      aria-label={label}
      value={value}
      rows={1}
      placeholder={placeholder}
      spellCheck
      onChange={(event) => onChange(event.target.value)}
      className={cn(
        "block w-full resize-none overflow-hidden rounded-[4px] bg-transparent p-0 [color:inherit] [font:inherit] [letter-spacing:inherit] outline-2 outline-offset-[5px] outline-dashed placeholder:opacity-40",
        className,
      )}
      style={{ caretColor: caret, outlineColor: `color-mix(in srgb, ${caret} 55%, transparent)` }}
    />
  )
}

/**
 * Body copy with the hashtags run inline in the network's link colour.
 * `clamp` collapses long copy behind a "more" toggle, as the feeds do. While
 * the card is editing, the copy becomes editable in place.
 */
export function Body({
  body,
  tags,
  tagClass,
  className,
  clamp,
  moreLabel = "…more",
  lead,
  caret = "#1d9bf0",
}: {
  body: string
  tags: string[]
  tagClass: string
  className?: string
  clamp?: number
  moreLabel?: string
  /** Rendered before the copy on the same line (Instagram's bold handle). */
  lead?: React.ReactNode
  caret?: string
}) {
  const edit = useEdit()
  const [open, setOpen] = React.useState(false)

  if (edit.editing) {
    return (
      <div className={className}>
        {lead ? <div className="mb-1">{lead}</div> : null}
        <EditableText value={edit.value} onChange={edit.onChange} label="Post copy" caret={caret} autoFocus />
        {tags.length ? (
          <p className="mt-1.5">
            {tags.map((tag) => (
              <span key={tag} className={cn("mr-1.5 inline-block", tagClass)}>
                {displayTag(tag)}
              </span>
            ))}
          </p>
        ) : null}
      </div>
    )
  }

  const long = !!clamp && body.split("\n").length + Math.floor(body.length / 60) > clamp
  const collapsed = long && !open
  return (
    <div className={className}>
      <p
        className="break-words whitespace-pre-line"
        style={collapsed ? { display: "-webkit-box", WebkitLineClamp: clamp, WebkitBoxOrient: "vertical", overflow: "hidden" } : undefined}
      >
        {lead}
        {body}
        {tags.length ? (
          <>
            {"\n"}
            {tags.map((tag) => (
              <span key={tag} className={cn("mr-1.5 inline-block", tagClass)}>
                {displayTag(tag)}
              </span>
            ))}
          </>
        ) : null}
      </p>
      {long ? (
        <button type="button" onClick={() => setOpen((value) => !value)} className="mt-0.5 opacity-60 hover:opacity-100">
          {open ? "Show less" : moreLabel}
        </button>
      ) : null}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Reactions (local to the preview — nothing is saved or sent)               */
/* -------------------------------------------------------------------------- */

export function useReaction(base = 0) {
  const [on, setOn] = React.useState(false)
  const [pops, setPops] = React.useState(0)
  return {
    on,
    count: base + (on ? 1 : 0),
    pops,
    toggle: () => {
      setOn((value) => !value)
      setPops((value) => value + 1)
    },
    set: (value: boolean) => {
      setOn(value)
      if (value) setPops((current) => current + 1)
    },
  }
}

/** Restarts a small scale "pop" every time `pops` changes. */
export function Pop({ pops, children, className }: { pops: number; children: React.ReactNode; className?: string }) {
  return (
    <span key={pops} className={cn("inline-flex", pops > 0 && "animate-like-pop", className)}>
      {children}
    </span>
  )
}

/** The big heart that blooms on a double-tap. */
export function HeartBurst({ burst, color = "#fff" }: { burst: number; color?: string }) {
  if (!burst) return null
  return (
    <span key={burst} aria-hidden className="animate-heart-burst pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
      <svg viewBox="0 0 24 24" className="size-24 drop-shadow-[0_6px_20px_rgb(0_0_0/0.35)]" fill={color}>
        <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.1 4.4 2.5.2.3.6.3.8 0 .8-1.4 2.3-2.5 4.4-2.5 3.7 0 5.8 3.8 4.3 7.3C19.5 16.4 12 21 12 21Z" />
      </svg>
    </span>
  )
}

/** The variant's images. Visual-first networks show an empty frame without one. */
export function mediaFor(_post: PreviewPost, assets: PreviewMedia[]) {
  return assets
}

const RATIO_CLASS: Record<Ratio, string> = {
  "1:1": "aspect-square",
  "4:5": "aspect-[4/5]",
  "16:9": "aspect-video",
  "9:16": "aspect-[9/16]",
}

/** One image, or a neutral "no image" frame, in a fixed or natural ratio. */
export function Cover({
  media,
  ratio,
  className,
  bare = false,
}: {
  media?: PreviewMedia
  ratio?: Ratio
  className?: string
  /** Fill the parent instead of keeping a ratio. */
  bare?: boolean
}) {
  const frame = cn(bare ? "size-full" : ratio ? RATIO_CLASS[ratio] : undefined, "w-full", className)
  if (!media) {
    return (
      <div
        className={cn(
          frame,
          !ratio && !bare && "aspect-square",
          "flex items-center justify-center bg-neutral-800 text-[12px] text-white/50",
        )}
      >
        No image attached
      </div>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- presigned storage URLs, not optimisable
    <img src={media.url} alt="" draggable={false} className={cn(frame, "object-cover")} />
  )
}

/** Media frame with carousel paging, counter and dots. */
export function Media({
  assets,
  ratio,
  className,
  dots = "overlay",
  counter = false,
  onDoubleClick,
  children,
}: {
  assets: PreviewMedia[]
  label?: string
  /** Force a frame, e.g. Instagram's 4:5. Defaults to the image's own ratio. */
  ratio?: Ratio
  className?: string
  dots?: "overlay" | "below" | "none"
  counter?: boolean
  onDoubleClick?: () => void
  /** Overlays inside the frame, e.g. a heart burst. */
  children?: React.ReactNode
}) {
  const [index, setIndex] = React.useState(0)
  if (!assets.length) return null
  const current = assets[Math.min(index, assets.length - 1)]
  const many = assets.length > 1
  return (
    <div>
      <div
        className={cn("group/media relative overflow-hidden select-none", className)}
        onDoubleClick={onDoubleClick}
      >
        <Cover media={current} ratio={ratio} />
        {children}
        {many ? (
          <>
            {counter ? (
              <span className="absolute top-3 right-3 rounded-full bg-black/60 px-2 py-0.5 text-[12px] font-medium text-white">
                {index + 1}/{assets.length}
              </span>
            ) : null}
            <button
              type="button"
              aria-label="Previous"
              onClick={() => setIndex((value) => Math.max(0, value - 1))}
              className={cn(
                "absolute top-1/2 left-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow opacity-0 transition-opacity group-hover/media:opacity-100",
                index === 0 && "hidden",
              )}
            >
              <ChevronLeftIcon className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Next"
              onClick={() => setIndex((value) => Math.min(assets.length - 1, value + 1))}
              className={cn(
                "absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black shadow opacity-0 transition-opacity group-hover/media:opacity-100",
                index === assets.length - 1 && "hidden",
              )}
            >
              <ChevronRightIcon className="size-4" />
            </button>
            {dots === "overlay" ? <Dots count={assets.length} index={index} className="absolute inset-x-0 bottom-2.5" light /> : null}
          </>
        ) : null}
      </div>
      {many && dots === "below" ? <Dots count={assets.length} index={index} className="mt-2.5" /> : null}
    </div>
  )
}

function Dots({ count, index, className, light }: { count: number; index: number; className?: string; light?: boolean }) {
  return (
    <div className={cn("flex justify-center gap-1", className)}>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={cn(
            "size-1.5 rounded-full transition-colors",
            light ? (i === index ? "bg-white" : "bg-white/45") : i === index ? "bg-[#0095f6]" : "bg-black/20",
          )}
        />
      ))}
    </div>
  )
}
