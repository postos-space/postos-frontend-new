"use client"

import * as React from "react"
import { BookmarkIcon, HeartIcon, MessageCircleIcon, MoreHorizontalIcon, SendIcon } from "lucide-react"

import { cn } from "@/lib/cn"
import { initials } from "@/lib/format"
import {
  Body,
  HeartBurst,
  Media,
  NATIVE_FONT,
  Pop,
  VerifiedBadge,
  count,
  identity,
  mediaFor,
  stats,
  useBodyText,
  useReaction,
  when,
  type PreviewProps,
} from "./shared"

/** Instagram, light feed: story-ring avatar, 4:5 media, action row, caption fold. */
export function InstagramPreview(props: PreviewProps) {
  const { post } = props
  const me = identity(props)
  const body = useBodyText(post)
  const numbers = stats()
  const assets = mediaFor(post, props.assets)
  const time = when(post, "long")
  const like = useReaction(numbers?.likes)
  const save = useReaction()
  const [burst, setBurst] = React.useState(0)

  return (
    <div style={NATIVE_FONT} className="overflow-hidden rounded-xl border border-black/10 bg-white text-[#000]">
      <div className="flex items-center gap-2.5 px-3 py-2.5">
        <span className="rounded-full bg-[conic-gradient(from_200deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5,#feda75)] p-[2px]">
          <span className="flex size-8 items-center justify-center rounded-full border-2 border-white bg-[linear-gradient(135deg,#8d5cff,#f28a7a)] text-[11px] font-semibold text-white">
            {initials(me.name)}
          </span>
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="flex items-center gap-1 text-[14px] font-semibold">
            {me.handle}
            <VerifiedBadge color="#0095f6" className="size-3.5" />
          </span>
          <span className="block text-[12px] text-black/55">{post.status === "published" ? "Original audio" : time}</span>
        </span>
        <MoreHorizontalIcon className="size-5" />
      </div>

      {/* Double-tap to like, as in the app. */}
      <Media
        assets={assets}
        label={me.label}
        ratio="4:5"
        dots="none"
        counter
        onDoubleClick={() => {
          like.set(true)
          setBurst((value) => value + 1)
        }}
      >
        <HeartBurst burst={burst} />
      </Media>

      <div className="flex items-center gap-4 px-3 pt-3 pb-1">
        <button type="button" aria-label={like.on ? "Unlike" : "Like"} aria-pressed={like.on} onClick={like.toggle} className="transition-opacity hover:opacity-60">
          <Pop pops={like.pops}>
            <HeartIcon className={cn("size-6", like.on && "fill-[#ff3040] text-[#ff3040]")} strokeWidth={1.8} />
          </Pop>
        </button>
        <MessageCircleIcon className="size-6 -scale-x-100" strokeWidth={1.8} />
        <SendIcon className="size-6" strokeWidth={1.8} />
        {assets.length > 1 ? (
          <span className="mx-auto flex gap-1">
            {assets.map((asset, index) => (
              <span key={asset.id} className={`size-1.5 rounded-full ${index === 0 ? "bg-[#0095f6]" : "bg-black/20"}`} />
            ))}
          </span>
        ) : null}
        <button type="button" aria-label={save.on ? "Remove from saved" : "Save"} aria-pressed={save.on} onClick={save.toggle} className="ml-auto transition-opacity hover:opacity-60">
          <Pop pops={save.pops}>
            <BookmarkIcon className={cn("size-6", save.on && "fill-current")} strokeWidth={1.8} />
          </Pop>
        </button>
      </div>
      <div className="px-3 pb-3 text-[14px] leading-[18px]">
        {like.count ? (
          <p className="mb-1 font-semibold">
            {count(like.count)} {like.count === 1 ? "like" : "likes"}
          </p>
        ) : null}
        <Body
          body={body}
          tags={me.tags}
          tagClass="text-[#00376b]"
          clamp={2}
          moreLabel="more"
          caret="#0095f6"
          lead={<span className="mr-1 font-semibold">{me.handle}</span>}
        />
        {numbers ? <p className="mt-1 text-black/50">View all {numbers.comments} comments</p> : null}
        <p className="mt-1.5 text-[11px] tracking-wide text-black/45 uppercase">{post.status === "published" ? time : "Not posted yet"}</p>
      </div>
    </div>
  )
}
