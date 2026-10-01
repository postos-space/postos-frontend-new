"use client"

import * as React from "react"
import { BookmarkIcon, HeartIcon, MessageCircleIcon, MoreHorizontalIcon, SendIcon } from "lucide-react"

import { cn } from "@/lib/cn"
import {
  Avatar,
  Body,
  HeartBurst,
  Media,
  MissingImage,
  NATIVE_FONT,
  Pop,
  identity,
  useBodyText,
  useReaction,
  when,
  type PreviewProps,
} from "./shared"

/** Instagram web feed, light: #000 ink, #737373 meta, #00376b links, image 4:5 to 1.91:1. */
export function InstagramPreview(props: PreviewProps) {
  const { post, assets } = props
  const me = identity(props)
  const body = useBodyText(post)
  const like = useReaction()
  const save = useReaction()
  const [burst, setBurst] = React.useState(0)

  return (
    <article style={NATIVE_FONT} className="bg-white pb-3 text-[14px] leading-[18px] text-black">
      <header className="flex items-center gap-2.5 py-2.5">
        <Avatar name={me.name} src={props.avatarUrl} size={32} />
        <p className="min-w-0 flex-1 truncate">
          <span className="font-semibold">{me.handle}</span>
          <span className="text-[#737373]"> • {when(post, "compact")}</span>
        </p>
        <MoreHorizontalIcon className="size-6" strokeWidth={1.8} />
      </header>

      {assets.length ? (
        <Media
          assets={assets}
          minAspect={0.8}
          maxAspect={1.91}
          counter
          className="rounded-[4px] border border-[#dbdbdb]"
          onDoubleClick={() => {
            like.set(true)
            setBurst((value) => value + 1)
          }}
        >
          <HeartBurst burst={burst} />
        </Media>
      ) : (
        <MissingImage aspect={0.8} note="Instagram posts need an image — attach a JPEG to the brief" className="rounded-[4px]" />
      )}

      <div className="flex items-center gap-4 pt-3 pb-2">
        <button type="button" aria-label={like.on ? "Unlike" : "Like"} aria-pressed={like.on} onClick={like.toggle} className="transition-opacity hover:opacity-50">
          <Pop pops={like.pops}>
            <HeartIcon className={cn("size-6", like.on && "fill-[#ff3040] text-[#ff3040]")} strokeWidth={2} />
          </Pop>
        </button>
        <MessageCircleIcon className="size-6 -scale-x-100" strokeWidth={2} />
        <SendIcon className="size-6" strokeWidth={2} />
        <button
          type="button"
          aria-label={save.on ? "Remove from saved" : "Save"}
          aria-pressed={save.on}
          onClick={save.toggle}
          className="ml-auto transition-opacity hover:opacity-50"
        >
          <Pop pops={save.pops}>
            <BookmarkIcon className={cn("size-6", save.on && "fill-current")} strokeWidth={2} />
          </Pop>
        </button>
      </div>

      {like.on ? <p className="mb-1 font-semibold">1 like</p> : null}
      <Body
        body={body}
        linkClass="text-[#00376b]"
        fold={125}
        moreLabel="… more"
        moreClass="text-[#737373]"
        caret="#0095f6"
        lead={<span className="mr-1 font-semibold">{me.handle}</span>}
      />
      <p className="mt-2 text-[#737373]">Add a comment…</p>
    </article>
  )
}
