"use client"

import * as React from "react"
import Image from "next/image"
import { format } from "date-fns"
import { CheckIcon, CopyIcon, RotateCwIcon, TriangleAlertIcon } from "lucide-react"
import { toast } from "sonner"

import { useMediaItems } from "@/api/hooks/use-media"
import type { ConversationMessage, ConversationPost } from "@/api/types"
import { cn } from "@/lib/cn"
import { Button } from "@/components/ui/button"
import { Tip } from "@/components/ui/tooltip"
import { AgentThinking, Markdown } from "./agent-parts"
import { PostCard } from "./post-card"

/* -------------------------------------------------------------------------- */
/*  Grouping                                                                   */
/* -------------------------------------------------------------------------- */

export type Turn =
  | { kind: "user"; key: string; message: ConversationMessage }
  | { kind: "agent"; key: string; messages: ConversationMessage[]; posts: ConversationPost[] }

/**
 * Split the transcript into turns: each user message, then everything the agent
 * produced in reply to it (its text and the drafts it created), in one block.
 */
export function groupTurns(messages: ConversationMessage[], posts: ConversationPost[]): Turn[] {
  type Item = { at: string; message?: ConversationMessage; post?: ConversationPost }
  const items: Item[] = [
    ...messages.filter((m) => m.role === "USER" || m.role === "ASSISTANT").map((message) => ({ at: message.createdAt, message })),
    ...posts.map((post) => ({ at: post.createdAt, post })),
  ].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))

  const turns: Turn[] = []
  let agent: Extract<Turn, { kind: "agent" }> | null = null
  for (const item of items) {
    if (item.message?.role === "USER") {
      turns.push({ kind: "user", key: item.message.id, message: item.message })
      agent = null
      continue
    }
    if (!agent) {
      agent = { kind: "agent", key: item.message?.id ?? item.post!.id, messages: [], posts: [] }
      turns.push(agent)
    }
    if (item.message) agent.messages.push(item.message)
    if (item.post) agent.posts.push(item.post)
  }
  return turns
}

const time = (iso: string) => format(new Date(iso), "HH:mm")
const fullTime = (iso: string) => format(new Date(iso), "EEE d MMM yyyy, HH:mm")

/* -------------------------------------------------------------------------- */
/*  Your messages                                                              */
/* -------------------------------------------------------------------------- */

function Thumbs({ mediaIds }: { mediaIds: string[] }) {
  const media = useMediaItems(mediaIds)
  if (!mediaIds.length) return null
  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {media.map((query, index) =>
        query.data?.previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- presigned storage URL
          <img
            key={mediaIds[index]}
            src={query.data.previewUrl}
            alt={query.data.originalFilename ?? "Attached image"}
            className="size-20 rounded-2xl border border-edge object-cover"
          />
        ) : (
          <span key={mediaIds[index]} className="size-20 animate-pulse rounded-2xl bg-raised" />
        ),
      )}
    </div>
  )
}

/** A message you sent. `pending` while the agent hasn't picked it up yet. */
export function UserBubble({
  text,
  mediaIds = [],
  at,
  pending = false,
}: {
  text: string
  mediaIds?: string[]
  at?: string
  pending?: boolean
}) {
  return (
    <div data-user-turn className="group/user animate-rise-in flex flex-col items-end gap-1.5 pl-10 sm:pl-24">
      <Thumbs mediaIds={mediaIds} />
      <p
        className={cn(
          "max-w-full rounded-[20px] rounded-br-[6px] border border-edge bg-raised px-4 py-2.5 text-[15px] leading-relaxed break-words whitespace-pre-line text-fg",
          pending && "text-fg-soft",
        )}
      >
        {text}
      </p>
      <span
        title={at ? fullTime(at) : undefined}
        className="pr-1 text-[11.5px] text-faint opacity-0 transition-opacity group-hover/user:opacity-100 group-focus-within/user:opacity-100"
      >
        {pending ? "Sending…" : at ? time(at) : null}
      </span>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  The agent                                                                  */
/* -------------------------------------------------------------------------- */

function AgentMark({ working }: { working?: boolean }) {
  return (
    <span className="relative mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[10px] border border-edge-strong bg-raised">
      {working ? <span aria-hidden className="animate-halo absolute inset-0 rounded-[10px] bg-accent/25" /> : null}
      <Image src="/short-logo.png" alt="" width={564} height={564} className="relative size-[18px]" />
    </span>
  )
}

/** The frame every agent reply shares: mark, name, time, then the reply. */
function AgentFrame({
  at,
  working,
  children,
  footer,
  tools,
}: {
  at?: string
  working?: boolean
  children: React.ReactNode
  footer?: React.ReactNode
  /** Small actions on the reply itself, revealed on hover or focus. */
  tools?: React.ReactNode
}) {
  return (
    <article className="group/agent animate-rise-in flex gap-3">
      <AgentMark working={working} />
      <div className="min-w-0 flex-1">
        <header className="flex h-8 items-center gap-2">
          <span className="text-[13.5px] font-medium text-fg">PostOS</span>
          {at ? (
            <time dateTime={at} title={fullTime(at)} className="text-[12px] text-faint">
              {time(at)}
            </time>
          ) : null}
          {tools ? (
            <span className="ml-auto opacity-0 transition-opacity group-hover/agent:opacity-100 focus-within:opacity-100">
              {tools}
            </span>
          ) : null}
        </header>
        <div className="flex flex-col gap-4">{children}</div>
        {footer ? <div className="mt-3">{footer}</div> : null}
      </div>
    </article>
  )
}

function CopyReply({ text }: { text: string }) {
  const [copied, setCopied] = React.useState(false)
  return (
    <Tip label={copied ? "Copied" : "Copy reply"}>
      <button
        type="button"
        aria-label="Copy reply"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            setCopied(true)
            window.setTimeout(() => setCopied(false), 1600)
          } catch {
            toast.error("Clipboard blocked by the browser")
          }
        }}
        className="flex size-8 items-center justify-center rounded-lg text-faint transition-colors hover:bg-hover hover:text-fg focus-visible:text-fg"
      >
        {copied ? <CheckIcon className="size-4 text-ok" /> : <CopyIcon className="size-4" />}
      </button>
    </Tip>
  )
}

/** One reply: what the agent said, then the drafts it made, then what you can do next. */
export function AgentReply({
  turn,
  fresh,
  actions,
}: {
  turn: Extract<Turn, { kind: "agent" }>
  /** Arrived during this visit: reveal it rather than pop it in. */
  fresh: boolean
  /** Quick replies, shown on the latest reply only. */
  actions?: React.ReactNode
}) {
  const text = turn.messages.map((message) => message.content.text ?? "").join("\n\n").trim()
  const at = turn.messages[turn.messages.length - 1]?.createdAt ?? turn.posts[0]?.createdAt
  return (
    <AgentFrame at={at} tools={text ? <CopyReply text={text} /> : null} footer={actions}>
      {text ? <Markdown content={text} reveal={fresh} /> : null}
      {/* Drafts use the full width on phones; the reply text keeps the indent. */}
      {turn.posts.map((post) => (
        <div key={post.id} className="-ml-11 sm:ml-0">
          <PostCard postId={post.id} />
        </div>
      ))}
    </AgentFrame>
  )
}

/** The agent at work — in the same slot its reply will land in. */
export function AgentWorking() {
  return (
    <AgentFrame working>
      <AgentThinking />
    </AgentFrame>
  )
}

/** The last message didn't get a reply. */
export function AgentFailed({ reason, onRetry }: { reason: string; onRetry: () => void }) {
  return (
    <AgentFrame>
      <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl border border-bad/30 bg-bad/[0.06] px-4 py-3">
        <TriangleAlertIcon className="size-4 shrink-0 text-bad" />
        <p className="min-w-0 flex-1 text-[13.5px] text-fg-soft">
          No reply came back. <span className="text-muted">{reason}</span>
        </p>
        <Button size="sm" variant="secondary" onClick={onRetry}>
          <RotateCwIcon className="size-3.5" />
          Send again
        </Button>
      </div>
    </AgentFrame>
  )
}

/* -------------------------------------------------------------------------- */
/*  Quick replies                                                              */
/* -------------------------------------------------------------------------- */

export type QuickReply = { label: string; message: string; primary?: boolean; prefill?: boolean }

/** When the newest draft can't go out as it is: fix it or drop it. */
export const FIX_REPLIES: QuickReply[] = [
  { label: "Change something…", message: "Revise the draft: ", prefill: true, primary: true },
  { label: "Don’t post", message: "Don’t post this." },
]

/** The approval step's common answers, one tap each (a draft is waiting). */
export const APPROVAL_REPLIES: QuickReply[] = [
  { label: "Approve", message: "Yes, go ahead.", primary: true },
  { label: "Schedule for the best time", message: "Schedule it for the next best time." },
  { label: "Make it shorter", message: "Make it shorter." },
  { label: "Change something…", message: "Revise the draft: ", prefill: true },
  { label: "Don’t post", message: "Don’t post this." },
]

export function QuickReplies({
  replies,
  onSend,
  onPrefill,
}: {
  replies: QuickReply[]
  onSend: (message: string) => void
  onPrefill: (message: string) => void
}) {
  return (
    <div role="group" aria-label="Quick replies" className="stagger flex flex-wrap gap-2">
      {replies.map((reply) => (
        <button
          key={reply.label}
          type="button"
          onClick={() => (reply.prefill ? onPrefill(reply.message) : onSend(reply.message))}
          className={cn(
            "h-9 rounded-full border px-4 text-[13.5px] transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            reply.primary
              ? "border-transparent bg-fg text-bg hover:bg-fg/85"
              : "border-edge-strong text-fg-soft hover:border-fg/30 hover:bg-hover hover:text-fg",
          )}
        >
          {reply.label}
        </button>
      ))}
    </div>
  )
}
