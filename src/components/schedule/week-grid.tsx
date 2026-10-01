"use client"

import * as React from "react"
import Link from "next/link"
import { useDraggable, useDroppable } from "@dnd-kit/core"
import { addDays, format, getISOWeek, isSameDay, isToday, isWeekend, startOfDay } from "date-fns"
import { BanIcon, ExternalLinkIcon, MoreVerticalIcon, SendIcon, XIcon } from "lucide-react"

import type { PostSummary } from "@/api/types"
import { cn } from "@/lib/cn"
import { PLATFORMS } from "@/lib/platforms"
import { canCancel, canPublish, canSchedule, canUnschedule, postHeadline, postPlatforms, uiStatus } from "@/lib/posts"
import type { PlatformId } from "@/lib/types"
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu"
import { PlatformGlyph } from "@/components/platform-glyph"
import { usePostActions } from "@/components/campaign/use-post-actions"

/** Vertical scale of the grid. */
export const PX_PER_HOUR = 132
const GAP = 10
const CARD_H = 236

export const slotId = (date: Date) => `slot:${format(date, "yyyy-MM-dd")}`

const SHORT: Record<PlatformId, string> = {
  x: "X",
  linkedin: "LI",
  instagram: "IG",
  facebook: "FB",
  tiktok: "TT",
  youtube: "YT",
}
const PASTELS = ["bg-blue", "bg-mint", "bg-pink", "bg-yellow"]

function minutesOf(iso: string) {
  const date = new Date(iso)
  return date.getHours() * 60 + date.getMinutes()
}

/** Hour window that fits the week's posts: an hour of lead-in, never past 8:00–21:00. */
export function hourRange(posts: PostSummary[]) {
  const minutes = posts.map((post) => minutesOf(post.scheduledAt!))
  const start = Math.max(0, Math.min(8, ...minutes.map((m) => Math.floor(m / 60) - 1)))
  const end = Math.max(21, ...minutes.map((m) => Math.ceil(m / 60) + 2))
  return { start, end: Math.min(24, end) }
}

type Placed = { post: PostSummary; top: number; height: number }

/** Put each card at its time, pushing later ones down when they would overlap. */
function layout(posts: PostSummary[], startHour: number): Placed[] {
  let bottom = -Infinity
  return [...posts]
    .sort((a, b) => (a.scheduledAt! < b.scheduledAt! ? -1 : 1))
    .map((post) => {
      const at = ((minutesOf(post.scheduledAt!) - startHour * 60) / 60) * PX_PER_HOUR
      const top = Math.max(at, bottom + GAP)
      bottom = top + CARD_H
      return { post, top, height: CARD_H }
    })
}

export function WeekGrid({
  weekStart,
  posts,
  now,
  nextId,
  onOpen,
}: {
  weekStart: Date
  /** Posts with `scheduledAt` set to when they go (or went) out. */
  posts: PostSummary[]
  now: number
  /** The next post to go out gets the highlight card. */
  nextId?: string
  onOpen: (post: PostSummary) => void
}) {
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))
  const inWeek = posts.filter((post) => days.some((day) => isSameDay(new Date(post.scheduledAt!), day)))
  const { start, end } = hourRange(inWeek)

  const columns = days.map((day) =>
    layout(
      inWeek.filter((post) => isSameDay(new Date(post.scheduledAt!), day)),
      start,
    ),
  )
  const height = Math.max(
    (end - start) * PX_PER_HOUR,
    ...columns.flat().map((placed) => placed.top + placed.height + 16),
  )
  const hours = Array.from({ length: (end - start) * 2 + 1 }, (_, index) => start * 60 + index * 30)

  const nowDate = new Date(now)
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes()
  const showNow = now > 0 && days.some((day) => isSameDay(day, nowDate)) && nowMinutes >= start * 60 && nowMinutes <= end * 60
  const nowTop = ((nowMinutes - start * 60) / 60) * PX_PER_HOUR

  return (
    <div className="rail overflow-x-auto pb-4">
      <div className="min-w-[1080px]">
        {/* Day headers */}
        <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] gap-3">
          <div className="flex flex-col items-center justify-center text-[13px] text-faint">
            <span>W</span>
            <span className="tabular-nums">{getISOWeek(weekStart)}</span>
          </div>
          {days.map((day) => (
            <div
              key={day.toISOString()}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-[18px] py-3.5 transition-colors",
                isToday(day) ? "bg-fg text-bg" : "bg-raised text-fg-soft",
                isWeekend(day) && !isToday(day) && "bg-raised/50 text-faint",
              )}
            >
              <span className="text-[13px] tracking-[0.06em] uppercase opacity-80">{format(day, "EEEE")}</span>
              <span className="text-[16px] tabular-nums">{format(day, "dd/MM")}</span>
            </div>
          ))}
        </div>

        {/* Grid */}
        <div className="relative mt-4 grid grid-cols-[56px_repeat(7,minmax(0,1fr))] gap-3" style={{ height }}>
          <div className="relative">
            {hours.map((minutes) => (
              <span
                key={minutes}
                className="absolute left-0 -translate-y-1/2 text-[12px] text-faint tabular-nums"
                style={{ top: ((minutes - start * 60) / 60) * PX_PER_HOUR }}
              >
                {format(new Date(2000, 0, 1, Math.floor(minutes / 60), minutes % 60), "HH:mm")}
              </span>
            ))}
            <span className="absolute top-0 right-3 bottom-0 w-px bg-edge" />
          </div>

          {days.map((day, index) => (
            <DayColumn key={day.toISOString()} day={day} now={now}>
              {columns[index].map(({ post, top, height: cardHeight }) => (
                <div key={post.id} className="absolute inset-x-0" style={{ top, height: cardHeight }}>
                  <EventCard post={post} tone={post.id === nextId ? "next" : undefined} onOpen={onOpen} />
                </div>
              ))}
            </DayColumn>
          ))}

          {showNow ? (
            <div className="pointer-events-none absolute right-0 left-0 z-20 flex items-center" style={{ top: nowTop }}>
              <span className="-translate-y-px rounded-md bg-pink px-1.5 py-0.5 text-[11.5px] font-medium text-[#151515] tabular-nums">
                {format(nowDate, "HH:mm")}
              </span>
              <span className="h-0 flex-1 border-t-[1.5px] border-dashed border-fg/45" />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function DayColumn({ day, now, children }: { day: Date; now: number; children: React.ReactNode }) {
  const past = now > 0 && day < startOfDay(new Date(now))
  const { setNodeRef, isOver } = useDroppable({ id: slotId(day), disabled: past })
  return (
    <div
      ref={setNodeRef}
      data-drop={past ? undefined : slotId(day)}
      className={cn(
        "relative rounded-[18px] transition-colors",
        isWeekend(day) ? "bg-raised/45" : "bg-transparent",
        isOver && "bg-accent-soft outline-2 outline-dashed outline-accent/40",
      )}
    >
      {children}
    </div>
  )
}

/* -------------------------------------------------------------------------- */

const TONE = {
  next: "bg-yellow text-[#151515]",
  published: "bg-blue text-[#151515]",
  failed: "bg-pink text-[#151515]",
  default: "bg-card text-fg",
}

/** A post as a planner event: icon, title, account, when, other channels, action. */
export function EventCard({
  post,
  tone,
  onOpen,
}: {
  post: PostSummary
  tone?: "next"
  onOpen: (post: PostSummary) => void
}) {
  const actions = usePostActions()
  const [lead, ...others] = postPlatforms(post)
  const meta = PLATFORMS[lead ?? "linkedin"]
  const status = uiStatus(post.status)
  const locked = !canSchedule(post.status)
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: post.id, disabled: locked })
  const liveUrl = post.variants.find((variant) => variant.externalPostUrl)?.externalPostUrl

  const kind =
    status === "published" || status === "partial"
      ? "published"
      : status === "failed"
        ? "failed"
        : tone === "next"
          ? "next"
          : "default"
  const onColour = kind !== "default"
  const stop = {
    onClick: (event: React.MouseEvent) => event.stopPropagation(),
    onPointerDown: (event: React.PointerEvent) => event.stopPropagation(),
  }

  return (
    <article
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(post)}
      className={cn(
        "group flex h-full cursor-pointer flex-col overflow-hidden rounded-[18px] p-3.5 text-left [&>*]:shrink-0 transition-[transform,box-shadow,opacity] duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-18px_rgb(0_0_0/0.45)] focus-visible:outline-2 focus-visible:outline-accent",
        TONE[kind],
        !locked && "active:cursor-grabbing",
        isDragging && "opacity-30",
      )}
    >
      <div className="flex items-start justify-between">
        <span className={cn("flex size-8 items-center justify-center rounded-full", onColour ? "bg-white/55" : "bg-pink/70")}>
          <PlatformGlyph platform={meta.id} className="size-3.5 text-[#151515]" />
        </span>
        <Menu>
          <MenuTrigger
            aria-label="Post actions"
            {...stop}
            className={cn(
              "-mr-1.5 flex size-7 items-center justify-center rounded-lg opacity-50 transition-opacity hover:opacity-100",
              onColour ? "hover:bg-black/10" : "hover:bg-hover",
            )}
          >
            <MoreVerticalIcon className="size-4" />
          </MenuTrigger>
          <MenuContent className="w-48">
            <MenuItem onClick={() => onOpen(post)}>Open post</MenuItem>
            {liveUrl ? (
              <MenuItem onClick={() => window.open(liveUrl, "_blank", "noopener")}>
                <ExternalLinkIcon />
                View live
              </MenuItem>
            ) : null}
            {canUnschedule(post.status) || canCancel(post.status) ? <MenuSeparator /> : null}
            {canUnschedule(post.status) ? (
              <MenuItem onClick={() => actions.unschedule(post.id)}>
                <XIcon />
                Unschedule
              </MenuItem>
            ) : null}
            {canCancel(post.status) ? (
              <MenuItem danger onClick={() => actions.cancel(post.id)}>
                <BanIcon />
                Cancel post
              </MenuItem>
            ) : null}
          </MenuContent>
        </Menu>
      </div>

      <p className="mt-2.5 line-clamp-3 text-[15px] leading-[1.3] font-medium">{postHeadline(post, 110)}</p>
      <p className={cn("mt-1 truncate text-[12.5px]", onColour ? "text-black/60" : "text-muted")}>
        {meta.name}
        {post.variants[0]?.accountName ? ` · ${post.variants[0].accountName}` : ""}
      </p>

      <div className="mt-2 flex items-center gap-2">
        <span className={cn("text-[12.5px] tabular-nums", onColour ? "text-black/55" : "text-muted")}>
          {format(new Date(post.scheduledAt!), "HH:mm")}
          {kind === "published" ? " · live" : ""}
        </span>
        {others.length ? (
          <span className="ml-auto flex -space-x-1" title="Also posting to">
            {others.slice(0, 3).map((platform, index) => (
              <span
                key={platform}
                title={PLATFORMS[platform].name}
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-[9px] font-semibold text-[#151515] ring-2",
                  PASTELS[index % PASTELS.length],
                  onColour ? "ring-white/60" : "ring-card",
                )}
              >
                {SHORT[platform]}
              </span>
            ))}
            {others.length > 3 ? (
              <span className="flex size-6 items-center justify-center rounded-full bg-white text-[9px] font-semibold text-[#151515] ring-2 ring-card">
                +{others.length - 3}
              </span>
            ) : null}
          </span>
        ) : null}
      </div>

      <div className="mt-auto pt-2.5">
        <CardAction post={post} onColour={onColour} actions={actions} stop={stop} />
      </div>
    </article>
  )
}

function CardAction({
  post,
  onColour,
  actions,
  stop,
}: {
  post: PostSummary
  onColour: boolean
  actions: ReturnType<typeof usePostActions>
  stop: { onClick: (event: React.MouseEvent) => void; onPointerDown: (event: React.PointerEvent) => void }
}) {
  const base = "flex h-8 w-full items-center justify-center gap-1.5 rounded-full text-[13px] font-medium transition-colors"
  const status = uiStatus(post.status)

  if (status === "publishing" || actions.pending.publish === post.id) {
    return <span className={cn(base, "bg-pink text-[#7a1f55]")}>Posting…</span>
  }
  if (status === "published" || status === "partial") {
    return (
      <span className={cn(base, onColour ? "bg-white/50 text-black/55" : "bg-hover text-muted")}>
        {status === "partial" ? "Partly published" : "Published"}
      </span>
    )
  }
  if (status === "failed") {
    return (
      <Link href="/connections" {...stop} className={cn(base, "bg-[#151515] text-white hover:bg-black")}>
        Check account
      </Link>
    )
  }
  if (canPublish(post.status)) {
    return (
      <button
        type="button"
        {...stop}
        onClick={(event) => {
          event.stopPropagation()
          actions.publish(post.id)
        }}
        className={cn(base, onColour ? "bg-[#151515] text-white hover:bg-black" : "bg-fg text-bg hover:bg-fg/85")}
      >
        <SendIcon className="size-3.5" />
        Post now
      </button>
    )
  }
  return (
    <span className={cn(base, onColour ? "bg-white/50 text-black/55" : "bg-hover text-muted")}>
      {status === "scheduled" ? "Queued" : status === "cancelled" ? "Cancelled" : "Draft"}
    </span>
  )
}
