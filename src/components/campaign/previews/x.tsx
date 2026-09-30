"use client"

import * as React from "react"
import {
  BarChart2Icon,
  BookmarkIcon,
  HeartIcon,
  MessageCircleIcon,
  MoreHorizontalIcon,
  Repeat2Icon,
  UploadIcon,
} from "lucide-react"

import { cn } from "@/lib/cn"
import {
  Avatar,
  Body,
  Media,
  NATIVE_FONT,
  Pop,
  VerifiedBadge,
  count,
  identity,
  stats,
  useBodyText,
  useReaction,
  when,
  type PreviewProps,
} from "./shared"

/** X, dark theme: #000 canvas, #2f3336 hairlines, #e7e9ea copy, #1d9bf0 links. */
export function XPreview(props: PreviewProps) {
  const { post, assets } = props
  const me = identity(props)
  const body = useBodyText(post)
  const numbers = stats()
  const like = useReaction(numbers?.likes)
  const repost = useReaction(numbers?.reposts)
  const save = useReaction()

  return (
    <div style={NATIVE_FONT} className="overflow-hidden rounded-2xl border border-[#2f3336] bg-black px-4 pt-3 pb-2 text-[#e7e9ea]">
      <div className="flex gap-3">
        <Avatar name={me.name} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 text-[15px] leading-5">
            <span className="truncate font-bold">{me.name}</span>
            <VerifiedBadge />
            <span className="truncate text-[#71767b]">@{me.handle}</span>
            <span className="text-[#71767b]">·</span>
            <span className="shrink-0 text-[#71767b]">{when(post)}</span>
            <MoreHorizontalIcon className="ml-auto size-[18px] shrink-0 text-[#71767b]" />
          </div>
          <Body body={body} tags={me.tags} tagClass="text-[#1d9bf0]" className="mt-0.5 text-[15px] leading-5" caret="#1d9bf0" />
          {assets.length ? <Media assets={assets} label={me.label} className="mt-3 rounded-2xl border border-[#2f3336]" /> : null}

          <div className="mt-1.5 -ml-2 flex items-center justify-between text-[13px] text-[#71767b]">
            <Action label="Reply" tone="#1d9bf0">
              <MessageCircleIcon className="size-[18px]" strokeWidth={1.75} />
              {numbers ? <span className="tabular-nums">{count(numbers.comments)}</span> : null}
            </Action>
            <Action
              label={repost.on ? "Undo repost" : "Repost"}
              pressed={repost.on}
              onClick={repost.toggle}
              tone="#00ba7c"
            >
              <Pop pops={repost.pops}>
                <Repeat2Icon className="size-[18px]" strokeWidth={repost.on ? 2.4 : 1.75} />
              </Pop>
              {repost.count ? <span className="tabular-nums">{count(repost.count)}</span> : null}
            </Action>
            <Action
              label={like.on ? "Unlike" : "Like"}
              pressed={like.on}
              onClick={like.toggle}
              tone="#f91880"
            >
              <Pop pops={like.pops}>
                <HeartIcon className={cn("size-[18px]", like.on && "fill-current")} strokeWidth={1.75} />
              </Pop>
              {like.count ? <span className="tabular-nums">{count(like.count)}</span> : null}
            </Action>
            <Action label="Views" tone="#1d9bf0">
              <BarChart2Icon className="size-[18px]" strokeWidth={1.75} />
              {numbers ? <span className="tabular-nums">{count(numbers.views)}</span> : null}
            </Action>
            <span className="flex items-center">
              <Action
                label={save.on ? "Remove bookmark" : "Bookmark"}
                pressed={save.on}
                onClick={save.toggle}
                tone="#1d9bf0"
              >
                <Pop pops={save.pops}>
                  <BookmarkIcon className={cn("size-[18px]", save.on && "fill-current")} strokeWidth={1.75} />
                </Pop>
              </Action>
              <Action label="Share" tone="#1d9bf0">
                <UploadIcon className="size-[18px]" strokeWidth={1.75} />
              </Action>
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

/** X's action button: a tinted circular halo on hover, the count beside it. */
function Action({
  label,
  tone,
  pressed,
  onClick,
  children,
}: {
  label: string
  /** The action's colour on hover and when on. */
  tone: string
  pressed?: boolean
  onClick?: () => void
  children: React.ReactNode
}) {
  const [icon, ...rest] = React.Children.toArray(children)
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      style={{ "--tone": tone } as React.CSSProperties}
      className={cn(
        "group flex items-center gap-0.5 transition-colors duration-150 hover:text-[var(--tone)]",
        pressed && "text-[var(--tone)]",
      )}
    >
      <span className="flex size-[34px] items-center justify-center rounded-full transition-colors duration-150 group-hover:bg-[color-mix(in_srgb,var(--tone)_12%,transparent)]">
        {icon}
      </span>
      {rest}
    </button>
  )
}
