"use client"

import * as React from "react"
import { BookmarkIcon, CheckIcon, HeartIcon, MessageCircleIcon, MusicIcon, PlusIcon, SearchIcon, Share2Icon } from "lucide-react"

import { cn } from "@/lib/cn"
import { displayTag } from "@/lib/hashtags"
import {
  Avatar,
  Cover,
  EditableText,
  HeartBurst,
  NATIVE_FONT,
  Pop,
  count,
  identity,
  mediaFor,
  stats,
  useEdit,
  useReaction,
  type PreviewProps,
} from "./shared"

function parseBeats(body: string) {
  return body
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const match = /^([A-Z0-9 ]+(?:\([^)]*\))?):\s*(.*)$/.exec(line)
      return match ? { label: match[1], text: match[2] } : { label: "", text: line }
    })
}

/** TikTok For You screen: full-bleed 9:16, right rail, caption over the video, then the script. */
export function TikTokPreview(props: PreviewProps) {
  const { post } = props
  const edit = useEdit()
  const me = identity(props)
  const numbers = stats()
  const [cover] = mediaFor(post, props.assets)
  const body = edit.editing ? edit.value : post.body
  const beats = parseBeats(body)
  const caption = beats[0]?.text ?? body

  const like = useReaction(numbers?.likes)
  const save = useReaction(numbers?.reposts)
  const [following, setFollowing] = React.useState(false)
  const [burst, setBurst] = React.useState(0)

  return (
    <div style={NATIVE_FONT} className="flex flex-col items-center gap-3">
      <div
        onDoubleClick={() => {
          like.set(true)
          setBurst((value) => value + 1)
        }}
        className="relative aspect-[9/16] w-full max-w-[290px] overflow-hidden rounded-[22px] border border-white/10 bg-black text-white shadow-2xl select-none"
      >
        <div className="absolute inset-0">
          <Cover media={cover} bare />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/75" />
        <HeartBurst burst={burst} color="#fe2c55" />

        <div className="absolute inset-x-0 top-3 flex items-center justify-center gap-4 text-[14px]">
          <span className="text-white/60">Following</span>
          <span className="font-semibold after:mx-auto after:mt-1 after:block after:h-0.5 after:w-6 after:rounded after:bg-white">For You</span>
          <SearchIcon className="absolute right-3 size-5" />
        </div>

        <div className="absolute right-2 bottom-20 flex flex-col items-center gap-4 text-[11px] font-semibold">
          <span className="relative mb-2">
            <Avatar name={me.name} size={42} className="ring-2 ring-white" />
            <button
              type="button"
              aria-label={following ? "Unfollow" : "Follow"}
              aria-pressed={following}
              onClick={() => setFollowing((value) => !value)}
              className={cn(
                "absolute -bottom-2 left-1/2 flex size-5 -translate-x-1/2 items-center justify-center rounded-full transition-colors",
                following ? "bg-white text-[#fe2c55]" : "bg-[#fe2c55] text-white",
              )}
            >
              {following ? <CheckIcon className="size-3" strokeWidth={3} /> : <PlusIcon className="size-3" strokeWidth={3} />}
            </button>
          </span>
          <button type="button" aria-label={like.on ? "Unlike" : "Like"} aria-pressed={like.on} onClick={like.toggle} className="flex flex-col items-center gap-1">
            <Pop pops={like.pops}>
              <HeartIcon className={cn("size-7 drop-shadow", like.on ? "fill-[#fe2c55] text-[#fe2c55]" : "fill-white/95 text-white/95")} strokeWidth={1.2} />
            </Pop>
            {count(like.count)}
          </button>
          <span className="flex flex-col items-center gap-1">
            <MessageCircleIcon className="size-7 fill-white/95 text-white/95 drop-shadow" strokeWidth={1.2} />
            {numbers ? count(numbers.comments) : ""}
          </span>
          <button type="button" aria-label={save.on ? "Remove from favourites" : "Add to favourites"} aria-pressed={save.on} onClick={save.toggle} className="flex flex-col items-center gap-1">
            <Pop pops={save.pops}>
              <BookmarkIcon className={cn("size-7 drop-shadow", save.on ? "fill-[#facd00] text-[#facd00]" : "fill-white/95 text-white/95")} strokeWidth={1.2} />
            </Pop>
            {save.count ? count(save.count) : ""}
          </button>
          <span className="flex flex-col items-center gap-1">
            <Share2Icon className="size-7 fill-white/95 text-white/95 drop-shadow" strokeWidth={1.2} />
            {numbers ? count(numbers.reposts) : ""}
          </span>
          <span className="size-9 animate-[spin_6s_linear_infinite] rounded-full border-[6px] border-[#222] bg-[linear-gradient(135deg,#8d5cff,#f28a7a)]" />
        </div>

        <div className="absolute right-16 bottom-4 left-3 text-[13px] leading-[18px]">
          <p className="font-semibold">@{me.handle}</p>
          <p className="mt-1 line-clamp-3">
            {caption} <span className="font-semibold">{me.tags.slice(0, 4).map(displayTag).join(" ")}</span>
          </p>
          <p className="mt-2 flex items-center gap-1.5 truncate text-[12px]">
            <MusicIcon className="size-3.5 shrink-0" />
            original sound — {me.name}
          </p>
        </div>
      </div>

      {edit.editing ? (
        <div className="w-full max-w-[290px] rounded-xl border border-white/10 bg-white/[0.03] p-3 font-mono text-[12.5px] leading-[19px] text-white/85">
          <p className="mb-2 font-sans text-[11px] text-white/45">Script — one beat per line. The first beat is the on-screen caption.</p>
          <EditableText value={edit.value} onChange={edit.onChange} label="TikTok script" caret="#fe2c55" autoFocus />
        </div>
      ) : beats.length > 1 ? (
        <ol className="w-full max-w-[290px] rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[12.5px] leading-snug">
          {beats.map((beat, index) => (
            <li key={index} className="flex gap-2 py-1">
              <span className="w-[74px] shrink-0 font-mono text-[10.5px] text-white/45 uppercase">{beat.label || `Beat ${index + 1}`}</span>
              <span className="text-white/85">{beat.text}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}
