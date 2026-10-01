"use client"

import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon, ImagePlusIcon } from "lucide-react"
import { differenceInHours, format, formatDistanceToNowStrict, isThisYear } from "date-fns"

import { cn } from "@/lib/cn"
import { initials } from "@/lib/format"
import type { UiStatus } from "@/lib/posts"
import type { PlatformId } from "@/lib/types"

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
  /** That account's profile picture, when the network shares it. */
  avatarUrl?: string | null
  /** A page / organisation rather than a person (LinkedIn, Facebook render them differently). */
  isOrganization?: boolean
  brandName: string
}

/** The system UI stack every network actually renders in. */
export const NATIVE_FONT: React.CSSProperties = {
  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  letterSpacing: "normal",
}

export function identity({ accountName, brandName }: PreviewProps) {
  const name = accountName || brandName || "Your brand"
  const handle = name.toLowerCase().replace(/[^a-z0-9._]+/g, "")
  return { name, handle, initials: initials(name) || "B" }
}

/* -------------------------------------------------------------------------- */
/*  Time, the way each network writes it                                      */
/* -------------------------------------------------------------------------- */

type TimeStyle = "compact" | "relative" | "long"

/**
 * When the post reads as posted. Drafts read as they will the moment they go
 * out ("now"); queued posts show their slot, since that is what matters.
 *  - compact:  "now", "2h", "3d", "Sep 30"            (X, LinkedIn, Facebook)
 *  - relative: "Just now", "2 hours ago"              (Instagram, YouTube)
 *  - long:     "Just now", "September 30"             (Facebook, over a day)
 */
export function when(post: PreviewPost, style: TimeStyle = "compact") {
  if (post.status !== "published" && post.scheduledAt) {
    return `Scheduled · ${format(new Date(post.scheduledAt), "EEE d MMM, HH:mm")}`
  }
  const at = post.status === "published" && post.publishedAt ? new Date(post.publishedAt) : null
  if (!at || Date.now() - at.getTime() < 60_000) return style === "compact" ? "now" : "Just now"

  if (style === "relative") return `${formatDistanceToNowStrict(at)} ago`
  if (differenceInHours(new Date(), at) >= 24) {
    const pattern = style === "long" ? "MMMM d" : "MMM d"
    return format(at, isThisYear(at) ? pattern : `${pattern}, yyyy`)
  }
  const [value, unit] = formatDistanceToNowStrict(at).split(" ")
  return `${value}${unit[0]}`
}

/* -------------------------------------------------------------------------- */
/*  Avatar                                                                     */
/* -------------------------------------------------------------------------- */

export function Avatar({
  name,
  src,
  size = 40,
  shape = "circle",
  className,
}: {
  name: string
  src?: string | null
  size?: number
  shape?: "circle" | "square"
  className?: string
}) {
  const [broken, setBroken] = React.useState(false)
  const rounding = shape === "circle" ? "rounded-full" : "rounded-[6px]"
  if (src && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- provider avatar URL
      <img
        src={src}
        alt=""
        onError={() => setBroken(true)}
        className={cn("shrink-0 object-cover", rounding, className)}
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <span
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center font-semibold text-white select-none", rounding, className)}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.38),
        background: "linear-gradient(135deg, #8d5cff 0%, #f28a7a 100%)",
      }}
    >
      {initials(name) || "B"}
    </span>
  )
}

/* -------------------------------------------------------------------------- */
/*  Copy: hashtags, mentions and links in the network's link style            */
/* -------------------------------------------------------------------------- */

const TOKEN = /(https?:\/\/[^\s]+|www\.[^\s]+|#[\p{L}\p{N}_]+|@[\p{L}\p{N}_.]+)/gu

/** "https://qacoffee.co/menu/summer" → "qacoffee.co/menu/summer", shortened like the feeds do. */
function displayUrl(url: string) {
  const bare = url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "")
  return bare.length > 28 ? `${bare.slice(0, 26)}…` : bare
}

export function RichText({ text, linkClass }: { text: string; linkClass: string }) {
  const parts = text.split(TOKEN)
  return (
    <>
      {parts.map((part, index) => {
        if (index % 2 === 0) return <React.Fragment key={index}>{part}</React.Fragment>
        const isUrl = /^(https?:\/\/|www\.)/.test(part)
        return (
          <span key={index} className={linkClass}>
            {isUrl ? displayUrl(part) : part}
          </span>
        )
      })}
    </>
  )
}

/** Cut at the last word break before `limit`, as the feeds' "more" folds do. */
function foldAt(text: string, limit: number) {
  if (text.length <= limit) return null
  const cut = text.slice(0, limit)
  const space = cut.search(/\s\S*$/)
  return (space > limit * 0.6 ? cut.slice(0, space) : cut).replace(/[\s.,;:!?-]+$/, "")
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
 * Post copy with hashtags, mentions and links styled like the network, folded
 * behind its "more" link after `fold` characters. Editable in place while the
 * card is editing.
 */
export function Body({
  body,
  linkClass,
  className,
  fold,
  moreLabel = "…more",
  moreClass,
  lead,
  caret,
}: {
  body: string
  linkClass: string
  className?: string
  /** Characters shown before the "more" fold; omit to never fold. */
  fold?: number
  moreLabel?: string
  moreClass?: string
  /** Rendered before the copy on the same line (Instagram's bold handle). */
  lead?: React.ReactNode
  caret: string
}) {
  const edit = useEdit()
  const [open, setOpen] = React.useState(false)

  if (edit.editing) {
    return (
      <div className={className}>
        {lead ? <div className="mb-1">{lead}</div> : null}
        <EditableText value={edit.value} onChange={edit.onChange} label="Post copy" caret={caret} autoFocus />
      </div>
    )
  }

  const folded = fold && !open ? foldAt(body, fold) : null
  return (
    <div className={className}>
      <p className="break-words whitespace-pre-line">
        {lead}
        <RichText text={folded ?? body} linkClass={linkClass} />
        {folded !== null ? (
          <>
            {" "}
            <button type="button" onClick={() => setOpen(true)} className={cn("hover:underline", moreClass)}>
              {moreLabel}
            </button>
          </>
        ) : null}
      </p>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Reactions (local to the preview — nothing is saved or sent)               */
/* -------------------------------------------------------------------------- */

export function useReaction() {
  const [on, setOn] = React.useState(false)
  const [pops, setPops] = React.useState(0)
  return {
    on,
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

/* -------------------------------------------------------------------------- */
/*  Media                                                                      */
/* -------------------------------------------------------------------------- */

/** Width / height, clamped to what the network will display (e.g. Instagram 4:5 to 1.91:1). */
export function aspectOf(media: PreviewMedia | undefined, min: number, max: number, fallback = 1) {
  if (!media?.width || !media.height) return fallback
  return Math.min(max, Math.max(min, media.width / media.height))
}

/** The empty frame a visual-first network shows until an image is attached. */
export function MissingImage({ aspect, note, className }: { aspect: number; note: string; className?: string }) {
  return (
    <div
      className={cn("flex flex-col items-center justify-center gap-2 bg-[#efefef] text-center text-[13px] text-[#737373]", className)}
      style={{ aspectRatio: aspect }}
    >
      <ImagePlusIcon className="size-6 opacity-70" strokeWidth={1.6} />
      <span className="max-w-[70%]">{note}</span>
    </div>
  )
}

/** One image, cropped to `aspect` the way the feed crops it. */
export function Photo({ media, aspect, className }: { media: PreviewMedia; aspect: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- presigned storage URLs, not optimisable
    <img
      src={media.url}
      alt=""
      draggable={false}
      className={cn("block w-full object-cover", className)}
      style={{ aspectRatio: aspect }}
    />
  )
}

/** Images with carousel paging, a counter and dots — the frame takes the first image's shape. */
export function Media({
  assets,
  minAspect,
  maxAspect,
  className,
  dots = "overlay",
  counter = false,
  onDoubleClick,
  children,
}: {
  assets: PreviewMedia[]
  minAspect: number
  maxAspect: number
  className?: string
  dots?: "overlay" | "none"
  counter?: boolean
  onDoubleClick?: () => void
  /** Overlays inside the frame, e.g. a heart burst. */
  children?: React.ReactNode
}) {
  const [index, setIndex] = React.useState(0)
  if (!assets.length) return null
  const current = assets[Math.min(index, assets.length - 1)]
  const aspect = aspectOf(assets[0], minAspect, maxAspect)
  const many = assets.length > 1
  return (
    <div className={cn("group/media relative overflow-hidden select-none", className)} onDoubleClick={onDoubleClick}>
      <Photo media={current} aspect={aspect} />
      {children}
      {many ? (
        <>
          {counter ? (
            <span className="absolute top-3 right-3 rounded-full bg-black/70 px-2 py-0.5 text-[12px] font-medium text-white">
              {index + 1}/{assets.length}
            </span>
          ) : null}
          <button
            type="button"
            aria-label="Previous image"
            onClick={() => setIndex((value) => Math.max(0, value - 1))}
            className={cn(
              "absolute top-1/2 left-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black opacity-0 shadow transition-opacity group-hover/media:opacity-100 focus-visible:opacity-100",
              index === 0 && "hidden",
            )}
          >
            <ChevronLeftIcon className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Next image"
            onClick={() => setIndex((value) => Math.min(assets.length - 1, value + 1))}
            className={cn(
              "absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-black opacity-0 shadow transition-opacity group-hover/media:opacity-100 focus-visible:opacity-100",
              index === assets.length - 1 && "hidden",
            )}
          >
            <ChevronRightIcon className="size-4" />
          </button>
          {dots === "overlay" ? (
            <span className="absolute inset-x-0 bottom-2.5 flex justify-center gap-1">
              {assets.map((asset, i) => (
                <span key={asset.id} className={cn("size-1.5 rounded-full", i === index ? "bg-white" : "bg-white/45")} />
              ))}
            </span>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
