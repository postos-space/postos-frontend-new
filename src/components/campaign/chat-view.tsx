"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ArrowRightIcon, CalendarClockIcon, PlugZapIcon } from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import {
  useConversation,
  useCreateConversation,
  useMessageSends,
  useSendMessage,
  type MessageSend,
} from "@/api/hooks/use-conversations"
import { usePostPreview } from "@/api/hooks/use-posts"
import { useSocialAccounts } from "@/api/hooks/use-social-accounts"
import { useScopeContext } from "@/api/scope-context"
import type { ConversationDetail } from "@/api/types"
import { cn } from "@/lib/cn"
import { postPlatforms } from "@/lib/posts"
import { ButtonLink } from "@/components/ui/button"
import { ErrorState, PageLoader } from "@/components/ui/loader"
import { PlatformTile } from "@/components/platform-glyph"
import BlurText from "@/components/reactbits/BlurText"
import { CampaignMenu } from "./campaign-menu"
import { Composer, type ComposerSubmit } from "./composer"
import {
  APPROVAL_REPLIES,
  AgentFailed,
  FIX_REPLIES,
  AgentReply,
  AgentWorking,
  QuickReplies,
  UserBubble,
  groupTurns,
} from "./conversation"

export const SUGGESTIONS = [
  {
    label: "Launch announcement",
    prompt: "Draft a launch announcement for our new cohort analysis feature for LinkedIn and X",
  },
  { label: "Contrarian take", prompt: "Write a contrarian thought-leadership post about why dashboards keep failing teams" },
  { label: "Customer proof", prompt: "Turn a customer result — 38% faster onboarding — into a post with real specifics" },
  { label: "Schedule for tomorrow", prompt: "Write a short post about our weekly product update and schedule it for tomorrow at 9am" },
]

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
  // Replies newer than this arrived while you were here, and ease in.
  const [openedAt] = React.useState(() => Date.now())

  const [input, setInput] = React.useState(initialPrompt)
  const [focusKey, setFocusKey] = React.useState(0)
  const scroller = React.useRef<HTMLDivElement>(null)
  // Scroll the newest user message to the top once it renders: instantly when the
  // campaign opens, smoothly after a send. Replies then grow below it in place.
  const anchor = React.useRef<ScrollBehavior | null>("instant")
  const [viewport, setViewport] = React.useState(0)

  const turns = React.useMemo(
    () => groupTurns(conversation.data?.messages ?? [], conversation.data?.posts ?? []),
    [conversation.data],
  )
  const pending = sends.filter((send) => send.status === "pending")
  const lastSend = sends[sends.length - 1]
  const failed = lastSend?.status === "error" ? lastSend : undefined
  const waiting = pending.filter((send) => unsent(send, conversation.data))
  const busy = pending.length > 0 || createConversation.isPending || (!conversationId && !!startedId)
  const empty = !conversationId && !busy

  React.useLayoutEffect(() => {
    const node = scroller.current
    if (!node) return
    const observer = new ResizeObserver(() => setViewport(node.clientHeight))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const send = (text: string, { mediaIds }: ComposerSubmit = { mediaIds: [] }) => {
    const prompt = text.trim()
    if (!prompt || busy) return
    const message = prompt
    const onError = (error: unknown) => toast.error("The agent couldn’t reply", { description: errorMessage(error) })
    setInput("")
    anchor.current = "smooth"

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
    anchor.current = "smooth"
    sendMessage.mutate({ conversationId: failed.conversationId, message: failed.message, mediaIds: failed.mediaIds })
  }

  const prefill = (text: string) => {
    setInput(text)
    setFocusKey((value) => value + 1)
  }

  // The latest exchange starts at the newest message you sent (a pending send counts).
  const startsNewTurn = waiting.length > 0 || createConversation.isPending
  const lastUser = turns.findLastIndex((turn) => turn.kind === "user")
  const turnStart = startsNewTurn ? turns.length : Math.max(0, lastUser)
  const turnKey = `${turnStart}:${waiting.length}:${createConversation.isPending}`

  React.useLayoutEffect(() => {
    const node = scroller.current
    const behavior = anchor.current
    // Wait for the viewport height: until then the latest turn has no min-height to scroll into.
    if (!node || !behavior || !viewport) return
    const users = node.querySelectorAll<HTMLElement>("[data-user-turn]")
    const latest = users[users.length - 1]
    if (!latest) return
    node.scrollTo({ top: Math.max(0, latest.offsetTop - 32), behavior })
    anchor.current = null
  }, [turnKey, conversation.isPending, viewport])

  const posts = conversation.data?.posts ?? []
  // Offer the approval answers while the newest draft is waiting on you.
  const newest = posts[posts.length - 1]
  const awaitingYou = !busy && !failed && newest?.status === "AWAITING_APPROVAL"
  const newestPreview = usePostPreview(awaitingYou ? newest.id : undefined)
  const needsFix = newestPreview.data?.variants.some((variant) => variant.errors.length > 0) ?? false
  const lastAgent = turns.findLastIndex((turn) => turn.kind === "agent")

  const renderTurn = (turn: (typeof turns)[number], index: number) =>
    turn.kind === "user" ? (
      <UserBubble
        key={turn.key}
        text={turn.message.content.text ?? ""}
        mediaIds={(turn.message.content.attachments ?? []).map((attachment) => attachment.mediaId)}
        at={turn.message.createdAt}
      />
    ) : (
      <AgentReply
        key={turn.key}
        turn={turn}
        fresh={turn.messages.some((message) => new Date(message.createdAt).getTime() > openedAt)}
        actions={
          index === lastAgent && awaitingYou ? (
            <QuickReplies
              replies={needsFix ? FIX_REPLIES : APPROVAL_REPLIES}
              onSend={(message) => send(message)}
              onPrefill={prefill}
            />
          ) : null
        }
      />
    )

  const title = conversation.data?.title || "Untitled campaign"
  const channels = [...new Set(posts.flatMap((post) => postPlatforms(post)))]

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

      <div ref={scroller} className={cn("scroll-slim relative min-h-0 flex-1 overflow-y-auto", empty && "flex items-center")}>
        {empty ? (
          <Hero brandName={client.name} input={input} setInput={setInput} send={send} initialMediaIds={initialMediaIds} />
        ) : conversation.isPending && !waiting.length && !createConversation.isPending ? (
          <PageLoader label="Loading the campaign" />
        ) : conversation.isError ? (
          <ErrorState error={conversation.error} title="Couldn’t load this campaign" onRetry={() => conversation.refetch()} />
        ) : (
          <div className="mx-auto flex w-full max-w-[780px] flex-col gap-8 px-4 py-8 md:px-6">
            {turns.slice(0, turnStart).map(renderTurn)}

            {/* At least a screen tall, so the newest message can sit at the top while the reply is short. */}
            <div className="flex flex-col gap-8" style={{ minHeight: viewport ? viewport - 64 : undefined }}>
              {turns.slice(turnStart).map((turn, index) => renderTurn(turn, turnStart + index))}

              {createConversation.isPending ? <UserBubble text={createConversation.variables ?? ""} pending /> : null}
              {waiting.map((item) => (
                <UserBubble key={item.submittedAt} text={item.message} mediaIds={item.mediaIds} pending />
              ))}
              {busy ? <AgentWorking /> : null}
              {failed && !busy ? <AgentFailed reason={errorMessage(failed.error)} onRetry={retry} /> : null}

            </div>
          </div>
        )}
      </div>

      {!empty ? (
        <div className="shrink-0 px-4 pt-2 pb-4 md:px-6">
          <div className="mx-auto w-full max-w-[780px]">
            <Composer
              value={input}
              onValueChange={setInput}
              onSubmit={(extra) => send(input, extra)}
              busy={busy}
              focusKey={focusKey}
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
  // The agent only drafts for connected accounts, so a brief can't go anywhere yet.
  const noChannels = !accounts.isPending && connected === 0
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

        {noChannels ? (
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
          sendDisabled={noChannels}
          autoFocus
          initialMediaIds={initialMediaIds}
          className={noChannels ? "mt-4" : "mt-9"}
        />

        <div className="stagger mt-5 flex flex-wrap justify-center gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion.label}
              type="button"
              disabled={noChannels}
              onClick={() => send(suggestion.prompt)}
              className="group flex h-9 items-center gap-2 rounded-full border border-edge px-4 text-[13.5px] text-fg-soft transition-colors hover:border-edge-strong hover:bg-hover hover:text-fg disabled:pointer-events-none disabled:text-faint"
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
