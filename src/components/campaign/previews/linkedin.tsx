"use client"

import * as React from "react"
import { CheckIcon, EarthIcon, HeartIcon, MessageSquareTextIcon, MoreHorizontalIcon, PlusIcon, Repeat2Icon, SendIcon, ThumbsUpIcon, XIcon } from "lucide-react"

import { cn } from "@/lib/cn"
import { Avatar, Body, Media, NATIVE_FONT, Pop, count, identity, stats, useBodyText, useReaction, when, type PreviewProps } from "./shared"

/** LinkedIn, light feed card: company page header, "…more" fold, reaction bar. */
export function LinkedInPreview(props: PreviewProps) {
  const { post, assets } = props
  const me = identity(props)
  const body = useBodyText(post)
  const numbers = stats()
  const like = useReaction(numbers?.likes)
  const [following, setFollowing] = React.useState(false)
  const followers = "Company page"

  return (
    <div style={NATIVE_FONT} className="overflow-hidden rounded-xl border border-black/10 bg-white text-[rgba(0,0,0,0.9)]">
      <div className="flex items-start gap-2 px-4 pt-3">
        <Avatar name={me.name} size={48} square />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[14px] font-semibold">{me.name}</p>
          <p className="truncate text-[12px] text-black/60">{followers}</p>
          <p className="flex items-center gap-1 text-[12px] text-black/60">
            {when(post)} · <EarthIcon className="size-3" />
          </p>
        </div>
        <button
          type="button"
          aria-pressed={following}
          onClick={() => setFollowing((value) => !value)}
          className={cn(
            "flex items-center gap-1 rounded-full px-2 py-1 text-[14px] font-semibold transition-colors",
            following ? "text-black/60 hover:bg-black/5" : "text-[#0a66c2] hover:bg-[#0a66c2]/10",
          )}
        >
          {following ? <CheckIcon className="size-4" strokeWidth={2.5} /> : <PlusIcon className="size-4" strokeWidth={2.5} />}
          {following ? "Following" : "Follow"}
        </button>
        <span className="ml-1 flex gap-2 pt-1 text-black/60">
          <MoreHorizontalIcon className="size-5" />
          <XIcon className="size-5" />
        </span>
      </div>
      <Body
        body={body}
        tags={me.tags}
        tagClass="font-semibold text-[#0a66c2]"
        className="px-4 pt-2 pb-2 text-[14px] leading-5"
        clamp={3}
        moreLabel="…more"
        caret="#0a66c2"
      />
      {assets.length ? <Media assets={assets} label={me.label} className="border-y border-black/5" /> : null}
      <div className="mx-4 flex items-center gap-1 border-b border-black/10 py-2 text-[12px] text-black/60">
        {like.count ? (
          <>
            <span className="flex -space-x-1">
              <span className="flex size-4 items-center justify-center rounded-full bg-[#378fe9] ring-1 ring-white">
                <ThumbsUpIcon className="size-2.5 fill-white text-white" />
              </span>
              {numbers ? (
                <span className="flex size-4 items-center justify-center rounded-full bg-[#df704d] ring-1 ring-white">
                  <HeartIcon className="size-2.5 fill-white text-white" />
                </span>
              ) : null}
            </span>
            <span className="ml-1">
              {like.on ? (like.count > 1 ? `You and ${count(like.count - 1)} others` : "You") : count(like.count)}
            </span>
            {numbers ? (
              <span className="ml-auto">
                {numbers.comments} comments · {numbers.reposts} reposts
              </span>
            ) : null}
          </>
        ) : (
          <span>Be the first to react</span>
        )}
      </div>
      <div className="flex justify-around px-2 py-1 text-[14px] font-semibold text-black/60">
        <button
          type="button"
          aria-pressed={like.on}
          onClick={like.toggle}
          className={cn("flex items-center gap-1.5 rounded-md px-2 py-2.5 transition-colors hover:bg-black/5", like.on && "text-[#0a66c2]")}
        >
          <Pop pops={like.pops}>
            <ThumbsUpIcon className={cn("size-[18px] -scale-x-100", like.on && "fill-current")} strokeWidth={1.8} />
          </Pop>
          <span className="hidden sm:inline">Like</span>
        </button>
        {[
          [MessageSquareTextIcon, "Comment"],
          [Repeat2Icon, "Repost"],
          [SendIcon, "Send"],
        ].map(([Icon, label]) => {
          const Glyph = Icon as typeof ThumbsUpIcon
          return (
            <span key={label as string} className="flex items-center gap-1.5 rounded-md px-2 py-2.5 hover:bg-black/5">
              <Glyph className="size-[18px]" strokeWidth={1.8} />
              <span className="hidden sm:inline">{label as string}</span>
            </span>
          )
        })}
      </div>
    </div>
  )
}
