"use client"

import * as React from "react"
import { EarthIcon, MessageSquareTextIcon, MoreHorizontalIcon, Repeat2Icon, SendIcon, ThumbsUpIcon } from "lucide-react"

import { cn } from "@/lib/cn"
import { Avatar, Body, Media, NATIVE_FONT, Pop, identity, useBodyText, useReaction, when, type PreviewProps } from "./shared"

/** LinkedIn feed card, light: rgba(0,0,0,.9) ink, rgba(0,0,0,.6) meta, #0a66c2 links, "…more" after ~210 characters. */
export function LinkedInPreview(props: PreviewProps) {
  const { post, assets } = props
  const me = identity(props)
  const body = useBodyText(post)
  const like = useReaction()

  return (
    <article
      style={NATIVE_FONT}
      className="overflow-hidden rounded-lg bg-white text-[rgba(0,0,0,0.9)] shadow-[0_0_0_1px_rgba(140,140,140,0.2)]"
    >
      <header className="flex items-start gap-2 px-4 pt-3">
        <Avatar name={me.name} src={props.avatarUrl} size={48} shape={props.isOrganization ? "square" : "circle"} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[14px] font-semibold">{me.name}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[12px] text-black/60">
            {when(post, "compact")} • <EarthIcon className="size-3" strokeWidth={2} />
          </p>
        </div>
        <MoreHorizontalIcon className="size-5 text-black/60" />
      </header>

      <Body
        body={body}
        linkClass="font-semibold text-[#0a66c2]"
        className="px-4 pt-3 pb-2 text-[14px] leading-5"
        fold={210}
        moreLabel="…more"
        moreClass="text-black/60"
        caret="#0a66c2"
      />
      {assets.length ? <Media assets={assets} minAspect={0.75} maxAspect={1.91} className="mt-1" /> : null}

      <div className="mx-4 mt-2 flex items-center gap-1 border-b border-black/[0.08] pb-2 text-[12px] text-black/60">
        {like.on ? (
          <>
            <span className="flex size-4 items-center justify-center rounded-full bg-[#378fe9]">
              <ThumbsUpIcon className="size-2.5 fill-white text-white" />
            </span>
            You
          </>
        ) : (
          <span className="h-4" />
        )}
      </div>
      <div className="flex justify-between px-2 py-1 text-[14px] font-semibold text-black/60">
        <button
          type="button"
          aria-pressed={like.on}
          onClick={like.toggle}
          className={cn("flex items-center gap-1.5 rounded px-2.5 py-2.5 transition-colors hover:bg-black/[0.08]", like.on && "text-[#0a66c2]")}
        >
          <Pop pops={like.pops}>
            <ThumbsUpIcon className={cn("size-[18px] -scale-x-100", like.on && "fill-current")} strokeWidth={1.8} />
          </Pop>
          <span className="hidden sm:inline">Like</span>
        </button>
        {(
          [
            [MessageSquareTextIcon, "Comment"],
            [Repeat2Icon, "Repost"],
            [SendIcon, "Send"],
          ] as const
        ).map(([Icon, label]) => (
          <span key={label} className="flex items-center gap-1.5 rounded px-2.5 py-2.5">
            <Icon className="size-[18px]" strokeWidth={1.8} />
            <span className="hidden sm:inline">{label}</span>
          </span>
        ))}
      </div>
    </article>
  )
}
