"use client"

import * as React from "react"
import { BarChart2Icon, BookmarkIcon, HeartIcon, MessageCircleIcon, MoreHorizontalIcon, Repeat2Icon, UploadIcon } from "lucide-react"

import { cn } from "@/lib/cn"
import { Avatar, Body, Media, NATIVE_FONT, Pop, identity, useBodyText, useReaction, when, type PreviewProps } from "./shared"

/** X timeline, dark: #000 canvas, #2f3336 hairlines, #e7e9ea copy, #71767b meta, #1d9bf0 links. */
export function XPreview(props: PreviewProps) {
  const { post, assets } = props
  const me = identity(props)
  const body = useBodyText(post)
  const like = useReaction()
  const repost = useReaction()
  const save = useReaction()

  return (
    <article style={NATIVE_FONT} className="border-y border-[#2f3336] bg-black px-4 pt-3 pb-1 text-[#e7e9ea]">
      <div className="flex gap-2">
        <Avatar name={me.name} src={props.avatarUrl} size={40} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1 text-[15px] leading-5">
            <span className="truncate font-bold">{me.name}</span>
            <span className="truncate text-[#71767b]">@{me.handle}</span>
            <span className="text-[#71767b]">·</span>
            <span className="shrink-0 text-[#71767b]">{when(post, "compact")}</span>
            <MoreHorizontalIcon className="ml-auto size-[18px] shrink-0 text-[#71767b]" />
          </div>
          <Body body={body} linkClass="text-[#1d9bf0]" className="mt-0.5 text-[15px] leading-5" caret="#1d9bf0" />
          {assets.length ? (
            <Media assets={assets} minAspect={0.75} maxAspect={1.91} className="mt-3 rounded-2xl border border-[#2f3336]" />
          ) : null}

          <div className="mt-1 -ml-2 flex items-center justify-between text-[13px] text-[#71767b]">
            <Action label="Reply" tone="#1d9bf0">
              <MessageCircleIcon className="size-[18px]" strokeWidth={1.75} />
            </Action>
            <Action label={repost.on ? "Undo repost" : "Repost"} pressed={repost.on} onClick={repost.toggle} tone="#00ba7c">
              <Pop pops={repost.pops}>
                <Repeat2Icon className="size-[18px]" strokeWidth={repost.on ? 2.4 : 1.75} />
              </Pop>
            </Action>
            <Action label={like.on ? "Unlike" : "Like"} pressed={like.on} onClick={like.toggle} tone="#f91880">
              <Pop pops={like.pops}>
                <HeartIcon className={cn("size-[18px]", like.on && "fill-current")} strokeWidth={1.75} />
              </Pop>
            </Action>
            <Action label="Views" tone="#1d9bf0">
              <BarChart2Icon className="size-[18px]" strokeWidth={1.75} />
            </Action>
            <span className="flex items-center">
              <Action label={save.on ? "Remove bookmark" : "Bookmark"} pressed={save.on} onClick={save.toggle} tone="#1d9bf0">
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
    </article>
  )
}

/** X's action button: a tinted circular halo on hover. */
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
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      style={{ "--tone": tone } as React.CSSProperties}
      className={cn("group flex items-center transition-colors duration-150 hover:text-[var(--tone)]", pressed && "text-[var(--tone)]")}
    >
      <span className="flex size-[34px] items-center justify-center rounded-full transition-colors duration-150 group-hover:bg-[color-mix(in_srgb,var(--tone)_12%,transparent)]">
        {children}
      </span>
    </button>
  )
}
