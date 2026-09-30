"use client"

import * as React from "react"
import { MoreVerticalIcon, Share2Icon, ThumbsDownIcon, ThumbsUpIcon } from "lucide-react"

import { cn } from "@/lib/cn"
import { displayTag } from "@/lib/hashtags"
import {
  Avatar,
  Cover,
  EditableText,
  NATIVE_FONT,
  Pop,
  count,
  identity,
  mediaFor,
  stats,
  useEdit,
  useReaction,
  when,
  type PreviewProps,
} from "./shared"

/** YouTube watch card, dark: 16:9 thumbnail, title, channel row, actions, description box. */
export function YouTubePreview(props: PreviewProps) {
  const { post } = props
  const edit = useEdit()
  const me = identity(props)
  const numbers = stats()
  const [cover] = mediaFor(post, props.assets)
  const body = edit.editing ? edit.value : post.body
  const [title = "", ...rest] = body.split("\n\n")
  const description = rest.join("\n\n")
  const update = (nextTitle: string, nextDescription: string) =>
    edit.onChange([nextTitle, nextDescription].filter((part, index) => index === 0 || part).join("\n\n"))

  const like = useReaction(numbers?.likes)
  const dislike = useReaction()
  const [subscribed, setSubscribed] = React.useState(false)

  return (
    <div style={NATIVE_FONT} className="overflow-hidden rounded-xl bg-[#0f0f0f] p-3 text-[#f1f1f1]">
      <div className="relative overflow-hidden rounded-xl">
        <Cover media={cover} ratio="16:9" />
        <span className="absolute right-2 bottom-2 rounded bg-black/80 px-1 py-px text-[12px] font-medium">4:32</span>
      </div>

      {edit.editing ? (
        <EditableText
          value={title}
          onChange={(value) => update(value.replace(/\n+/g, " "), description)}
          label="Video title"
          caret="#3ea6ff"
          autoFocus
          className="mt-3 text-[16px] leading-[22px] font-semibold"
        />
      ) : (
        <p className="mt-3 line-clamp-2 text-[16px] leading-[22px] font-semibold">{title}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        <Avatar name={me.name} size={36} />
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[15px] font-semibold">{me.name}</p>
          <p className="text-[12px] text-[#aaa]">{numbers ? `${count(numbers.views)} views · ${when(post, "long")}` : when(post)}</p>
        </div>
        <button
          type="button"
          aria-pressed={subscribed}
          onClick={() => setSubscribed((value) => !value)}
          className={cn(
            "h-9 rounded-full px-4 text-[14px] font-medium transition-colors",
            subscribed ? "bg-white/10 text-white hover:bg-white/20" : "bg-white text-black hover:bg-white/85",
          )}
        >
          {subscribed ? "Subscribed" : "Subscribe"}
        </button>
      </div>

      <div className="mt-3 flex items-center gap-2 text-[14px] font-medium">
        <span className="flex h-9 items-center rounded-full bg-white/10">
          <button
            type="button"
            aria-label={like.on ? "Remove like" : "Like"}
            aria-pressed={like.on}
            onClick={() => {
              like.toggle()
              if (dislike.on) dislike.toggle()
            }}
            className="flex h-full items-center gap-2 rounded-l-full pr-3 pl-3.5 hover:bg-white/10"
          >
            <Pop pops={like.pops}>
              <ThumbsUpIcon className={cn("size-5", like.on && "fill-current")} strokeWidth={1.6} />
            </Pop>
            {like.count ? count(like.count) : null}
          </button>
          <span className="h-6 w-px bg-white/20" />
          <button
            type="button"
            aria-label={dislike.on ? "Remove dislike" : "Dislike"}
            aria-pressed={dislike.on}
            onClick={() => {
              dislike.toggle()
              if (like.on) like.toggle()
            }}
            className="flex h-full items-center rounded-r-full pr-3.5 pl-3 hover:bg-white/10"
          >
            <Pop pops={dislike.pops}>
              <ThumbsDownIcon className={cn("size-5", dislike.on && "fill-current")} strokeWidth={1.6} />
            </Pop>
          </button>
        </span>
        <span className="flex h-9 items-center gap-2 rounded-full bg-white/10 px-3.5">
          <Share2Icon className="size-4" strokeWidth={1.8} />
          Share
        </span>
        <MoreVerticalIcon className="ml-auto size-5 text-[#aaa]" />
      </div>

      {description || edit.editing ? (
        <div className="mt-3 rounded-xl bg-white/10 p-3 text-[13px] leading-[19px] whitespace-pre-line">
          {edit.editing ? (
            <EditableText value={description} onChange={(value) => update(title, value)} label="Video description" caret="#3ea6ff" placeholder="Description" />
          ) : (
            description
          )}
          {me.tags.length ? <p className="mt-2 text-[#3ea6ff]">{me.tags.map(displayTag).join(" ")}</p> : null}
        </div>
      ) : null}
    </div>
  )
}
