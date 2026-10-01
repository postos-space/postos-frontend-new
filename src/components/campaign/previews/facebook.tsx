"use client"

import { EarthIcon, MessageCircleIcon, MoreHorizontalIcon, Share2Icon, ThumbsUpIcon } from "lucide-react"

import { cn } from "@/lib/cn"
import { Avatar, Body, Media, NATIVE_FONT, Pop, identity, useBodyText, useEdit, useReaction, when, type PreviewProps } from "./shared"

/** Facebook Page post, light: #050505 copy, #65676b meta, #0064d1 links; short text-only posts set large. */
export function FacebookPreview(props: PreviewProps) {
  const { post, assets } = props
  const me = identity(props)
  const body = useBodyText(post)
  const edit = useEdit()
  const like = useReaction()
  // Facebook sets short, single-paragraph posts without media in large type.
  const large = !assets.length && !edit.editing && body.length <= 85 && !body.includes("\n")

  return (
    <article style={NATIVE_FONT} className="overflow-hidden rounded-lg bg-white text-[#050505] shadow-[0_1px_2px_rgba(0,0,0,0.2)]">
      <header className="flex items-center gap-2 px-4 pt-3">
        <Avatar name={me.name} src={props.avatarUrl} size={40} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[15px] font-semibold">{me.name}</p>
          <p className="mt-0.5 flex items-center gap-1 text-[13px] text-[#65676b]">
            {when(post, "long")} · <EarthIcon className="size-3" strokeWidth={2} />
          </p>
        </div>
        <MoreHorizontalIcon className="size-5 text-[#65676b]" />
      </header>

      <Body
        body={body}
        linkClass="text-[#0064d1]"
        className={cn("px-4 pt-3 pb-3", large ? "text-[24px] leading-[28px]" : "text-[15px] leading-5")}
        fold={480}
        moreLabel="See more"
        moreClass="font-semibold"
        caret="#0866ff"
      />
      {assets.length ? <Media assets={assets} minAspect={0.8} maxAspect={1.91} /> : null}

      <div className="mx-4 flex h-8 items-center gap-1.5 text-[15px] text-[#65676b]">
        {like.on ? (
          <>
            <span className="flex size-[18px] items-center justify-center rounded-full bg-[#1877f2]">
              <ThumbsUpIcon className="size-2.5 fill-white text-white" />
            </span>
            You
          </>
        ) : null}
      </div>
      <div className="mx-3 flex border-t border-[#ced0d4] py-1 text-[15px] font-semibold text-[#65676b]">
        <button
          type="button"
          aria-pressed={like.on}
          onClick={like.toggle}
          className={cn("flex flex-1 items-center justify-center gap-2 rounded-md py-1.5 transition-colors hover:bg-black/5", like.on && "text-[#0866ff]")}
        >
          <Pop pops={like.pops}>
            <ThumbsUpIcon className={cn("size-5", like.on && "fill-current")} strokeWidth={1.8} />
          </Pop>
          Like
        </button>
        {(
          [
            [MessageCircleIcon, "Comment"],
            [Share2Icon, "Share"],
          ] as const
        ).map(([Icon, label]) => (
          <span key={label} className="flex flex-1 items-center justify-center gap-2 py-1.5">
            <Icon className="size-5" strokeWidth={1.8} />
            {label}
          </span>
        ))}
      </div>
    </article>
  )
}
