"use client"

import { EarthIcon, HeartIcon, MessageCircleIcon, MoreHorizontalIcon, Share2Icon, ThumbsUpIcon, XIcon } from "lucide-react"

import { cn } from "@/lib/cn"
import { Avatar, Body, Media, NATIVE_FONT, Pop, count, identity, stats, useBodyText, useReaction, when, type PreviewProps } from "./shared"

/** Facebook Page post, light: #050505 copy, #65676b meta, full-bleed media. */
export function FacebookPreview(props: PreviewProps) {
  const { post, assets } = props
  const me = identity(props)
  const body = useBodyText(post)
  const numbers = stats()
  const like = useReaction(numbers?.likes)

  return (
    <div style={NATIVE_FONT} className="overflow-hidden rounded-xl border border-black/10 bg-white text-[#050505]">
      <div className="flex items-center gap-2.5 px-4 pt-3">
        <Avatar name={me.name} size={40} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[15px] font-semibold">{me.name}</p>
          <p className="flex items-center gap-1 text-[13px] text-[#65676b]">
            {when(post)} · <EarthIcon className="size-3" />
          </p>
        </div>
        <MoreHorizontalIcon className="size-5 text-[#65676b]" />
        <XIcon className="size-5 text-[#65676b]" />
      </div>
      <Body
        body={body}
        tags={me.tags}
        tagClass="font-semibold text-[#0064d1]"
        className="px-4 pt-2.5 pb-3 text-[15px] leading-5"
        clamp={5}
        moreLabel="See more"
        caret="#0866ff"
      />
      {assets.length ? <Media assets={assets} label={me.label} /> : null}
      <div className="mx-4 flex items-center gap-1.5 border-b border-black/10 py-2.5 text-[15px] text-[#65676b]">
        {like.count ? (
          <>
            <span className="flex -space-x-1">
              <span className="flex size-[18px] items-center justify-center rounded-full bg-[#1877f2] ring-2 ring-white">
                <ThumbsUpIcon className="size-2.5 fill-white text-white" />
              </span>
              {numbers ? (
                <span className="flex size-[18px] items-center justify-center rounded-full bg-[#f33e58] ring-2 ring-white">
                  <HeartIcon className="size-2.5 fill-white text-white" />
                </span>
              ) : null}
            </span>
            {like.on ? (like.count > 1 ? `You and ${count(like.count - 1)} others` : "You") : count(like.count)}
            {numbers ? (
              <span className="ml-auto">
                {numbers.comments} comments {numbers.reposts} shares
              </span>
            ) : null}
          </>
        ) : (
          <span className="text-[13px]">No reactions yet</span>
        )}
      </div>
      <div className="flex justify-around px-2 py-1 text-[15px] font-semibold text-[#65676b]">
        <button
          type="button"
          aria-pressed={like.on}
          onClick={like.toggle}
          className={cn("flex items-center gap-2 rounded-md px-3 py-2 transition-colors hover:bg-black/5", like.on && "text-[#0866ff]")}
        >
          <Pop pops={like.pops}>
            <ThumbsUpIcon className={cn("size-5", like.on && "fill-current")} strokeWidth={1.8} />
          </Pop>
          Like
        </button>
        {[
          [MessageCircleIcon, "Comment"],
          [Share2Icon, "Share"],
        ].map(([Icon, label]) => {
          const Glyph = Icon as typeof ThumbsUpIcon
          return (
            <span key={label as string} className="flex items-center gap-2 rounded-md px-3 py-2 hover:bg-black/5">
              <Glyph className="size-5" strokeWidth={1.8} />
              {label as string}
            </span>
          )
        })}
      </div>
    </div>
  )
}
