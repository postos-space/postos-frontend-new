"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ArrowRightIcon, CalendarClockIcon, ImageIcon, LayoutGridIcon, PlugZapIcon, RotateCwIcon, TriangleAlertIcon } from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import {
  useConversation,
  useCreateConversation,
  useMessageSends,
  useSendMessage,
  type MessageSend,
} from "@/api/hooks/use-conversations"
import { usePosts } from "@/api/hooks/use-posts"
import { useSocialAccounts } from "@/api/hooks/use-social-accounts"
import { useScopeContext } from "@/api/scope-context"
import type { ConversationDetail, ConversationMessage, ConversationPost } from "@/api/types"
import { cn } from "@/lib/cn"
import { PLATFORMS, platformId } from "@/lib/platforms"
import { postPlatforms } from "@/lib/posts"
import { staggerSlots } from "@/lib/schedule"
import { Button, ButtonLink } from "@/components/ui/button"
import { ErrorState, PageLoader } from "@/components/ui/loader"
import { PlatformTile } from "@/components/platform-glyph"
import BlurText from "@/components/reactbits/BlurText"
import { AgentThinking, Markdown } from "./agent-parts"
import { CampaignMenu } from "./campaign-menu"
import { Composer, type ComposerSubmit } from "./composer"
import { PostCard } from "./post-card"
import { usePostActions } from "./use-post-actions"

export const SUGGESTIONS = [
  {
    label: "Launch announcement",
    prompt: "Draft a launch announcement for our new cohort analysis feature for LinkedIn and X",
  },
  { label: "Contrarian take", prompt: "Write a contrarian thought-leadership post about why dashboards keep failing teams" },
  { label: "Customer proof", prompt: "Turn a customer result — 38% faster onboarding — into a post with real specifics" },
  { label: "Schedule for tomorrow", prompt: "Write a short post about our weekly product update and schedule it for tomorrow at 9am" },
]

type TimelineItem =
  | { kind: "message"; at: string; message: ConversationMessage }
  | { kind: "post"; at: string; post: ConversationPost }

function timeline(conversation: ConversationDetail | undefined): TimelineItem[] {
  if (!conversation) return []
  const items: TimelineItem[] = [
    ...conversation.messages
      .filter((message) => message.role === "USER" || message.role === "ASSISTANT")
      .map((message) => ({ kind: "message" as const, at: message.createdAt, message })),
    ...conversation.posts.map((post) => ({ kind: "post" as const, at: post.createdAt, post })),
  ]
  return items.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))
}

/** A send not yet reflected in the loaded transcript. */
function unsent(send: MessageSend, conversation: ConversationDetail | undefined) {
  return !conversation?.messages.some(
    (message) =>
      message.role === "USER" &&
      message.content.text === send.message &&
      new Date(message.createdAt).getTime() >= send.submittedAt - 60_000,
  )
}

export function ChatView({
  conversationId,
  initialPrompt = "",
  initialMediaIds = [],
}: {
  /** Undefined on /create until the first message starts a campaign. */
  conversationId?: string
  initialPrompt?: string
  initialMediaIds?: string[]
}) {
  const router = useRouter()
  const { client } = useScopeContext()
  const conversation = useConversation(conversationId)
  const createConversation = useCreateConversation()
  const sendMessage = useSendMessage()
  // Set on /create once the campaign exists, while the URL switches over.
  const [startedId, setStartedId] = React.useState<string>()
  const sends = useMessageSends(conversationId ?? startedId)

  const [input, setInput] = React.useState(initialPrompt)
  const scroller = React.useRef<HTMLDivElement>(null)
  const pinned = React.useRef(true)

  const items = React.useMemo(() => timeline(conversation.data), [conversation.data])
  const pending = sends.filter((send) => send.status === "pending")
  const lastSend = sends[sends.length - 1]
  const failed = lastSend?.status === "error" ? lastSend : undefined
  const waiting = pending.filter((send) => unsent(send, conversation.data))
  const busy = pending.length > 0 || createConversation.isPending || (!conversationId && !!startedId)
  const empty = !conversationId && !busy

  // Follow the transcript as it grows, unless the user scrolled up.
  React.useEffect(() => {
    const node = scroller.current
    if (node && pinned.current) node.scrollTop = node.scrollHeight
  }, [items.length, pending.length, failed])

  const send = (text: string, { mediaIds }: ComposerSubmit = { mediaIds: [] }) => {
    const prompt = text.trim()
    if (!prompt || busy) return
    const message = prompt
    const onError = (error: unknown) => toast.error("The agent couldn’t reply", { description: errorMessage(error) })
    setInput("")
    pinned.current = true

    if (conversationId) {
      sendMessage.mutate({ conversationId, message, mediaIds: mediaIds.length ? mediaIds : undefined }, { onError })
      return
    }
    // First message: create the campaign, start the run, then move to its URL.
    createConversation.mutate(prompt.slice(0, 120), {
      onSuccess: (created) => {
        setStartedId(created.id)
        sendMessage.mutate({ conversationId: created.id, message, mediaIds: mediaIds.length ? mediaIds : undefined })
        router.replace(`/campaigns/${created.id}`)
      },
      onError: (error) => {
        setInput(prompt)
        toast.error("Couldn’t start the campaign", { description: errorMessage(error) })
      },
    })
  }

  const retry = () => {
    if (!failed || !conversationId) return
    sendMessage.mutate({ conversationId: failed.conversationId, message: failed.message, mediaIds: failed.mediaIds })
  }

  const title = conversation.data?.title || "Untitled campaign"
  const channels = [...new Set(conversation.data?.posts.flatMap((post) => postPlatforms(post)) ?? [])]
  const posts = conversation.data?.posts ?? []

  return (
    <div className="flex h-full min-h-0 flex-col">
      {conversation.data ? (
        <div className="flex shrink-0 items-center gap-3 border-b border-edge px-4 pb-3 md:px-8">
          <p className="min-w-0 flex-1 truncate text-[15px] text-fg">{title}</p>
          <span className="hidden items-center gap-1 sm:flex">
            {channels.map((platform) => (
              <PlatformTile key={platform} platform={platform} className="size-6 rounded-md" glyphClassName="size-3" />
            ))}
          </span>
          <ButtonLink href="/schedule" variant="ghost" size="sm">
            <CalendarClockIcon className="size-3.5" />
            <span className="hidden sm:inline">Schedule</span>
          </ButtonLink>
          <CampaignMenu conversationId={conversation.data.id} title={title} onDeleted={() => router.push("/campaigns")} />
        </div>
      ) : null}

      <div
        ref={scroller}
        onScroll={() => {
          const node = scroller.current
          if (node) pinned.current = node.scrollHeight - node.scrollTop - node.clientHeight < 140
        }}
        className={cn("scroll-slim relative min-h-0 flex-1 overflow-y-auto", empty && "flex items-center")}
      >
        {empty ? (
          <Hero brandName={client.name} input={input} setInput={setInput} send={send} initialMediaIds={initialMediaIds} />
        ) : conversation.isPending && !waiting.length && !createConversation.isPending ? (
          <PageLoader label="Loading the campaign" />
        ) : conversation.isError ? (
          <ErrorState error={conversation.error} title="Couldn’t load this campaign" onRetry={() => conversation.refetch()} />
        ) : (
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8 md:px-8">
            {items.map((item, index) =>
              item.kind === "post" ? (
                <div key={item.post.id} className="animate-rise-in">
                  <PostCard postId={item.post.id} />
                </div>
              ) : item.message.role === "USER" ? (
                <UserMessage key={item.message.id} message={item.message} divider={index > 0} />
              ) : (
                <Markdown key={item.message.id} content={item.message.content.text ?? ""} />
              ),
            )}

            {createConversation.isPending ? (
              <h2 className="animate-rise-in text-[24px] leading-snug tracking-[0.005em] text-balance text-fg/80 md:text-[28px]">
                {createConversation.variables}
              </h2>
            ) : null}
            {waiting.map((send) => (
              <h2
                key={send.submittedAt}
                className={cn(
                  "animate-rise-in text-[24px] leading-snug tracking-[0.005em] text-balance text-fg/80 md:text-[28px]",
                  items.length > 0 && "border-t border-edge pt-8",
                )}
              >
                {send.message}
              </h2>
            ))}
            {busy ? <AgentThinking /> : null}

            {failed && !busy ? (
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-bad/30 bg-bad/[0.06] px-4 py-3">
                <TriangleAlertIcon className="size-4 shrink-0 text-bad" />
                <p className="min-w-0 flex-1 text-[13px] text-fg-soft">
                  The agent couldn’t reply: <span className="text-muted">{errorMessage(failed.error)}</span>
                </p>
                <Button size="sm" variant="secondary" onClick={retry}>
                  <RotateCwIcon className="size-3.5" />
                  Retry
                </Button>
              </div>
            ) : null}

            {!busy ? <BulkActions posts={posts} /> : null}
          </div>
        )}
      </div>

      {!empty ? (
        <div className="shrink-0 px-4 pt-2 pb-4 md:px-8">
          <div className="mx-auto w-full max-w-4xl">
            <Composer
              value={input}
              onValueChange={setInput}
              onSubmit={(extra) => send(input, extra)}
              busy={busy}
              placeholder="Approve, ask for a revision, another channel, or a new post…"
            />
            <p className="mt-2 text-center text-[11.5px] text-faint">
              Nothing is published or scheduled until you approve it
            </p>
          </div>
        </div>
      ) : null}
    </div>
  )
}

/* -------------------------------------------------------------------------- */

function UserMessage({ message, divider }: { message: ConversationMessage; divider: boolean }) {
  const attachments = message.content.attachments ?? []
  return (
    <div className={cn("animate-rise-in", divider && "border-t border-edge pt-8")}>
      <h2 className="text-[24px] leading-snug tracking-[0.005em] text-balance whitespace-pre-line text-fg md:text-[28px]">
        {message.content.text}
      </h2>
      {attachments.length ? (
        <p className="mt-3 flex items-center gap-1.5 text-[12.5px] text-muted">
          <ImageIcon className="size-3.5" />
          {attachments.length} {attachments.length === 1 ? "image" : "images"} attached
        </p>
      ) : null}
    </div>
  )
}

/** Approve and queue every post awaiting approval at the next best slots. */
function BulkActions({ posts }: { posts: ConversationPost[] }) {
  const allPosts = usePosts()
  const actions = usePostActions()
  const [queueing, setQueueing] = React.useState(false)
  const schedulable = posts.filter((post) => post.status === "AWAITING_APPROVAL")
  if (schedulable.length < 2) return null

  const queue = async () => {
    setQueueing(true)
    const taken = (allPosts.data ?? []).flatMap((post) => (post.scheduledAt ? [post.scheduledAt] : []))
    const slots = staggerSlots(
      schedulable.map((post) => post.id),
      taken,
    )
    const results = await Promise.all(slots.map((slot) => actions.schedule(slot.id, slot.iso, { quiet: true })))
    setQueueing(false)
    const done = results.filter(Boolean).length
    if (done) {
      toast.success(`Queued ${done} ${done === 1 ? "post" : "posts"} at the next best slots`, {
        description: "Drag them around on the schedule for a different rhythm.",
      })
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-edge bg-card px-4 py-3">
      <LayoutGridIcon className="size-4 text-muted" />
      <span className="text-[13.5px] text-fg">{schedulable.length} awaiting approval</span>
      <span className="hidden text-[12.5px] text-muted sm:inline">
        {[...new Set(schedulable.flatMap((post) => post.variants.map((variant) => PLATFORMS[platformId(variant.platform)].name)))].join(
          " · ",
        )}
      </span>
      <span className="ml-auto flex gap-2">
        <Button size="sm" variant="primary" disabled={queueing} onClick={queue}>
          <CalendarClockIcon className="size-3.5" />
          {queueing ? "Queueing…" : "Approve & queue at best times"}
        </Button>
        <ButtonLink href="/schedule" size="sm" variant="ghost">
          Open schedule
        </ButtonLink>
      </span>
    </div>
  )
}

/* -------------------------------------------------------------------------- */

function Hero({
  brandName,
  input,
  setInput,
  send,
  initialMediaIds,
}: {
  brandName: string
  input: string
  setInput: (value: string) => void
  send: (text: string, extra?: ComposerSubmit) => void
  initialMediaIds: string[]
}) {
  const accounts = useSocialAccounts()
  const connected = accounts.data?.filter((account) => account.status === "ACTIVE").length ?? 0
  const heading = brandName ? `What is ${brandName} posting today?` : "What are we posting today?"

  return (
    <div className="relative w-full">
      <div aria-hidden className="bg-grid-dark pointer-events-none absolute inset-0 -top-24" />
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 h-72 w-[42rem] max-w-full -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(141_128_255/0.16),transparent)] blur-2xl"
      />
      <div className="relative mx-auto flex w-full max-w-3xl flex-col px-4 py-12 md:py-16">
        <BlurText
          key={heading}
          text={heading}
          delay={70}
          animateBy="words"
          direction="top"
          className="justify-center text-center text-[34px] leading-[1.12] font-medium tracking-[-0.01em] text-fg md:text-[46px]"
        />
        <p className="animate-rise-in mx-auto mt-4 max-w-lg text-center text-[15px] leading-relaxed text-muted">
          Describe the moment — the agent drafts a native post per channel and waits for your approval.
        </p>

        {!accounts.isPending && connected === 0 ? (
          <div className="animate-rise-in mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-warn/30 bg-warn/[0.07] px-4 py-3">
            <PlugZapIcon className="size-4 shrink-0 text-warn" />
            <p className="min-w-0 flex-1 text-[13.5px] text-fg-soft">
              <span className="text-fg">Connect a channel first.</span> The agent only drafts and publishes for connected
              accounts.
            </p>
            <ButtonLink href="/connections" variant="primary" size="sm">
              Connect channels
            </ButtonLink>
          </div>
        ) : null}

        <Composer
          value={input}
          onValueChange={setInput}
          onSubmit={(extra) => send(input, extra)}
          busy={false}
          autoFocus
          initialMediaIds={initialMediaIds}
          className={!accounts.isPending && connected === 0 ? "mt-4" : "mt-9"}
        />

        <div className="stagger mt-5 flex flex-wrap justify-center gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion.label}
              type="button"
              onClick={() => send(suggestion.prompt)}
              className="group flex h-9 items-center gap-2 rounded-full border border-edge px-4 text-[13.5px] text-fg-soft transition-colors hover:border-edge-strong hover:bg-hover hover:text-fg"
            >
              {suggestion.label}
              <ArrowRightIcon className="size-3.5 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
            </button>
          ))}
        </div>

      </div>
    </div>
  )
}
