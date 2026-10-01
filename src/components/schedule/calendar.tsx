"use client"

import * as React from "react"
import { useDraggable, useDroppable } from "@dnd-kit/core"
import {
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isBefore,
  isSameDay,
  isSameMonth,
  isToday,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns"

import type { PostSummary } from "@/api/types"
import { cn } from "@/lib/cn"
import { PLATFORMS } from "@/lib/platforms"
import { canSchedule, postHeadline, postPlatforms } from "@/lib/posts"
import { PlatformTile } from "@/components/platform-glyph"

export const dayId = (date: Date) => `day:${format(date, "yyyy-MM-dd")}`

/** A scheduled post as a compact, draggable chip. */
export function PostChip({
  post,
  onOpen,
  draggable = true,
  showTime = true,
  className,
}: {
  post: PostSummary
  onOpen?: (post: PostSummary) => void
  draggable?: boolean
  showTime?: boolean
  className?: string
}) {
  const locked = !canSchedule(post.status)
  const lead = postPlatforms(post)[0] ?? "linkedin"
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: post.id,
    disabled: !draggable || locked,
  })
  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={() => onOpen?.(post)}
      {...attributes}
      {...listeners}
      className={cn(
        "group flex w-full items-center gap-1.5 rounded-lg border border-edge bg-raised py-1 pr-2 pl-1 text-left text-[11.5px] transition-[background-color,opacity,border-color] hover:border-edge-strong hover:bg-hover",
        isDragging && "opacity-30",
        !locked && draggable && "cursor-grab active:cursor-grabbing",
        className,
      )}
      style={{ boxShadow: `inset 2px 0 0 ${PLATFORMS[lead].color === "#0f1419" ? "var(--app-fg)" : PLATFORMS[lead].color}` }}
    >
      <PlatformTile platform={lead} className="size-4 shrink-0 rounded-[4px] ring-0" glyphClassName="size-2.5" />
      {showTime && post.scheduledAt ? (
        <span className="shrink-0 text-muted tabular-nums">{format(new Date(post.scheduledAt), "HH:mm")}</span>
      ) : null}
      <span className="min-w-0 truncate text-fg-soft">{postHeadline(post, 60)}</span>
    </button>
  )
}

function DayCell({
  date,
  month,
  posts,
  onOpen,
  now,
}: {
  date: Date
  month: Date
  posts: PostSummary[]
  onOpen: (post: PostSummary) => void
  now: number
}) {
  const past = isBefore(date, startOfDay(new Date(now || Date.UTC(2000, 0, 1))))
  const { setNodeRef, isOver } = useDroppable({ id: dayId(date), disabled: past })
  const visible = posts.slice(0, 3)
  return (
    <div
      ref={setNodeRef}
      data-drop={past ? undefined : dayId(date)}
      className={cn(
        "flex min-h-[124px] flex-col gap-1 border-t border-l border-edge p-1.5 transition-colors",
        !isSameMonth(date, month) && "bg-fg/[0.035]",
        past && "opacity-55",
        isOver && "bg-accent-soft",
      )}
    >
      <span
        className={cn(
          "mb-0.5 flex size-6 items-center justify-center rounded-full text-[12px] tabular-nums",
          isToday(date) ? "bg-fg text-bg" : isSameMonth(date, month) ? "text-fg-soft" : "text-faint",
        )}
      >
        {format(date, "d")}
      </span>
      {visible.map((post) => (
        <PostChip key={post.id} post={post} onOpen={onOpen} />
      ))}
      {posts.length > visible.length ? (
        <button
          type="button"
          onClick={() => onOpen(posts[visible.length])}
          className="px-1 text-left text-[11px] text-muted hover:text-fg"
        >
          +{posts.length - visible.length} more
        </button>
      ) : null}
    </div>
  )
}

export function MonthGrid({
  month,
  posts,
  onOpen,
  now,
}: {
  month: Date
  posts: PostSummary[]
  onOpen: (post: PostSummary) => void
  now: number
}) {
  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(month), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(month), { weekStartsOn: 1 }),
  })
  return (
    <div className="overflow-hidden rounded-[20px] border-r border-b border-edge bg-card">
      <div className="grid grid-cols-7">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => (
          <span key={label} className="border-t border-l border-edge px-2.5 py-2 text-[12px] text-muted first:rounded-tl-[20px]">
            {label}
          </span>
        ))}
        {days.map((date) => (
          <DayCell
            key={date.toISOString()}
            date={date}
            month={month}
            now={now}
            posts={posts.filter((post) => post.scheduledAt && isSameDay(new Date(post.scheduledAt), date))}
            onOpen={onOpen}
          />
        ))}
      </div>
    </div>
  )
}
