"use client"

import * as React from "react"
import Link from "next/link"
import {
  BanIcon,
  CalendarClockIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  Loader2Icon,
  MoreHorizontalIcon,
  PencilIcon,
  SendIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import { useSendMessage } from "@/api/hooks/use-conversations"
import { useMediaItems } from "@/api/hooks/use-media"
import { usePost, usePostPreview } from "@/api/hooks/use-posts"
import { useScopeContext } from "@/api/scope-context"
import type { PostDetail, PostDetailVariant, PostStatus } from "@/api/types"
import { cn } from "@/lib/cn"
import { scheduleLabel } from "@/lib/format"
import { PLATFORMS, platformId } from "@/lib/platforms"
import { STATUS_LABEL, canCancel, canPublish, canSchedule, canUnschedule, uiStatus, type UiStatus } from "@/lib/posts"
import { Button } from "@/components/ui/button"
import { ErrorState, Skeleton } from "@/components/ui/loader"
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu"
import { PlatformGlyph, PlatformTile } from "@/components/platform-glyph"
import RubberSegment from "@/components/reactbits/RubberSegment"
import SpotlightCard from "@/components/reactbits/SpotlightCard"
import { PostPreview } from "./previews"
import { PreviewEditProvider, type PreviewMedia, type PreviewPost } from "./previews/shared"
import { SchedulePicker } from "./schedule-picker"
import { usePostActions } from "./use-post-actions"

export const STATUS_STYLE: Record<UiStatus, string> = {
  draft: "bg-edge text-fg-soft",
  awaiting: "bg-warn/15 text-warn",
  scheduled: "bg-accent-soft text-accent",
  publishing: "bg-accent-soft text-accent",
  published: "bg-ok/12 text-ok",
  partial: "bg-warn/15 text-warn",
  failed: "bg-bad/12 text-bad",
  cancelled: "bg-edge text-muted",
}

export function StatusBadge({ status }: { status: PostStatus }) {
  const ui = uiStatus(status)
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[11px] leading-4 whitespace-nowrap", STATUS_STYLE[ui])}>
      {STATUS_LABEL[ui]}
    </span>
  )
}

/** Why a variant failed, from its latest publish attempt. */
function variantError(variant: PostDetailVariant) {
  if (variant.status !== "FAILED" && variant.status !== "NEEDS_REVIEW") return null
  const attempt = [...variant.publishAttempts].sort((a, b) => b.attemptNumber - a.attemptNumber)[0]
  return attempt?.errorMessage ?? (variant.status === "NEEDS_REVIEW" ? "Needs review before retrying." : "Publishing failed.")
}

/** A post (one variant per channel), loaded by id, with approve / schedule / publish. */
export function PostCard({ postId, showCampaignLink = false }: { postId: string; showCampaignLink?: boolean }) {
  const post = usePost(postId)
  const preview = usePostPreview(postId)

  if (post.isPending) return <Skeleton className="h-[360px] rounded-[20px]" />
  if (post.isError) {
    return (
      <div className="rounded-[20px] border border-edge bg-card">
        <ErrorState error={post.error} title="Couldn’t load this post" onRetry={() => post.refetch()} className="py-10" />
      </div>
    )
  }
  return <LoadedPostCard post={post.data} preview={preview.data} showCampaignLink={showCampaignLink} />
}

function LoadedPostCard({
  post,
  preview,
  showCampaignLink,
}: {
  post: PostDetail
  preview: ReturnType<typeof usePostPreview>["data"]
  showCampaignLink: boolean
}) {
  const { client } = useScopeContext()
  const actions = usePostActions()
  const send = useSendMessage()
  const [selected, setSelected] = React.useState(0)
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState("")
  const [copied, setCopied] = React.useState(false)

  const variant = post.variants[Math.min(selected, post.variants.length - 1)]
  const variantPreview = preview?.variants.find((item) => item.id === variant?.id)
  const media = useMediaItems(variantPreview?.mediaIds ?? [])
  const assets = media.flatMap((query): PreviewMedia[] =>
    query.data?.previewUrl
      ? [{ id: query.data.id, url: query.data.previewUrl, width: query.data.width, height: query.data.height }]
      : [],
  )

  if (!variant) {
    return (
      <div className="rounded-[20px] border border-edge bg-card p-5 text-[13px] text-muted">
        This post has no channel variants yet.
      </div>
    )
  }

  const platform = platformId(variant.platform)
  const meta = PLATFORMS[platform]
  const status = uiStatus(post.status)
  const busy = {
    publish: actions.pending.publish === post.id,
    schedule: actions.pending.schedule === post.id,
  }
  const publishing = status === "publishing" || busy.publish
  const locked = ["publishing", "published", "partial", "cancelled"].includes(status) || busy.publish
  const text = variant.text
  const length = editing ? draft.length : (variantPreview?.sanitizedLength ?? text.length)
  const limit = variantPreview?.limit ?? meta.limit
  const ratio = Math.min(1, length / limit)
  const over = length > limit
  const near = !over && ratio > 0.85
  const problems = [
    ...(variantPreview?.errors.map((error) => error.message) ?? []),
    ...(variantError(variant) ? [variantError(variant)!] : []),
  ]

  const previewPost: PreviewPost = {
    id: variant.id,
    platform,
    body: text,
    status: variant.status === "PUBLISHED" ? "published" : status,
    scheduledAt: post.scheduledAt,
    publishedAt: variant.publishedAt ?? post.publishedAt,
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error("Clipboard blocked by the browser")
    }
  }

  const startEditing = () => {
    setDraft(text)
    setEditing(true)
  }

  // The API has no direct edit: the agent drafts a revised post from the new copy.
  const requestEdit = () => {
    const next = draft.replace(/\s+$/, "")
    if (!next.trim()) return toast.error("A post needs some copy")
    if (next === text || !post.conversationId) return setEditing(false)
    send.mutate(
      {
        conversationId: post.conversationId,
        message: `Please revise the ${meta.name} copy of the latest draft to exactly this text:\n\n${next}`,
      },
      {
        onSuccess: () => toast.success("Revision drafted", { description: "Review the new draft in the campaign." }),
        onError: (error) => toast.error("Couldn’t send the revision", { description: errorMessage(error) }),
      },
    )
    toast("Sent to the agent", { description: `It will draft a revised ${meta.name} post.` })
    setEditing(false)
  }

  return (
    <SpotlightCard
      as="article"
      spotlightColor="rgba(255, 255, 255, 0.06)"
      className={cn(
        "flex flex-col rounded-[20px] border bg-card transition-colors",
        editing
          ? "border-accent/45 shadow-[0_0_0_4px_rgb(141_128_255/0.08)]"
          : status === "failed"
            ? "border-bad/35"
            : status === "published"
              ? "border-ok/25"
              : "border-edge hover:border-edge-strong",
      )}
    >
      <header className="relative z-10 flex items-center gap-2.5 border-b border-edge px-4 py-3">
        {post.variants.length > 1 ? (
          <RubberSegment
            aria-label="Channels"
            size="sm"
            value={variant.id}
            onChange={(_, index) => setSelected(index)}
            disabled={editing}
            equalSlots={false}
            items={post.variants.map((item) => ({
              value: item.id,
              label: PLATFORMS[platformId(item.platform)].name,
              icon: <PlatformGlyph platform={platformId(item.platform)} className="size-3" />,
            }))}
            trackColor="var(--app-panel)"
            thumbColor="var(--app-fg)"
            textColor="var(--app-fg-soft)"
            activeTextColor="var(--app-bg)"
            radius={10}
          />
        ) : (
          <>
            <PlatformTile platform={platform} className="size-7 rounded-lg" glyphClassName="size-3.5" />
            <span className="min-w-0 truncate text-[14px] text-fg">{meta.name}</span>
          </>
        )}
        <StatusBadge status={post.status} />
        <span className="ml-auto flex items-center gap-1">
          <Menu>
            <MenuTrigger
              aria-label="Post options"
              className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-hover hover:text-fg data-[popup-open]:bg-hover"
            >
              <MoreHorizontalIcon className="size-4" />
            </MenuTrigger>
            <MenuContent className="w-56">
              <MenuLabel>{meta.name} post</MenuLabel>
              <MenuItem onClick={copy}>
                <CopyIcon />
                Copy text
              </MenuItem>
              {variant.externalPostUrl ? (
                <MenuItem onClick={() => window.open(variant.externalPostUrl!, "_blank", "noopener")}>
                  <ExternalLinkIcon />
                  View on {meta.name}
                </MenuItem>
              ) : null}
              <MenuItem disabled={locked || editing || !post.conversationId} onClick={startEditing}>
                <PencilIcon />
                Request an edit
              </MenuItem>
              {canUnschedule(post.status) ? (
                <MenuItem onClick={() => actions.unschedule(post.id)}>
                  <XIcon />
                  Remove from schedule
                </MenuItem>
              ) : null}
              {canCancel(post.status) ? (
                <>
                  <MenuSeparator />
                  <MenuItem danger onClick={() => actions.cancel(post.id)}>
                    <BanIcon />
                    Cancel post
                  </MenuItem>
                </>
              ) : null}
            </MenuContent>
          </Menu>
        </span>
      </header>

      <div
        className="relative z-10 flex-1 p-4"
        onKeyDown={(event) => {
          if (!editing) return
          if (event.key === "Escape") {
            event.preventDefault()
            setEditing(false)
          } else if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault()
            requestEdit()
          }
        }}
      >
        {editing ? (
          <p className="animate-rise-in mb-3 flex items-center gap-2 text-[12px] text-muted">
            <PencilIcon className="size-3.5 text-accent" />
            <span className="text-fg-soft">The agent will draft a revised post from your edit</span>
            <span className="ml-auto hidden font-mono text-[11px] text-faint sm:inline">esc cancel · ⌘↵ send</span>
          </p>
        ) : null}
        {/* The preview is the editor: its copy becomes editable in place. */}
        <PreviewEditProvider value={{ editing, value: draft, onChange: setDraft }}>
          <PostPreview post={previewPost} assets={assets} accountName={variant.accountName} brandName={client.name} />
        </PreviewEditProvider>

        {problems.length ? (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-bad/10 p-2.5 text-[12.5px] text-bad">
            <TriangleAlertIcon className="mt-px size-3.5 shrink-0" />
            <ul className="flex-1">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
            {status === "failed" ? (
              <Link href="/connections" className="shrink-0 underline underline-offset-2">
                Check account
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="relative z-10 px-4 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-edge">
            <div
              className={cn("h-full rounded-full transition-all duration-300", over ? "bg-bad" : near ? "bg-warn" : "bg-fg-soft")}
              style={{ width: `${Math.max(2, ratio * 100)}%` }}
            />
          </div>
          <span className={cn("font-mono text-[11px] tabular-nums", over ? "text-bad" : "text-faint")}>
            {length}/{limit}
          </span>
        </div>
      </div>

      <footer className="relative z-10 flex flex-wrap items-center gap-1.5 border-t border-edge px-3 py-2.5">
        {editing ? (
          <>
            <span className={cn("px-2 text-[12.5px]", over ? "text-bad" : "text-muted")}>
              {over ? `${length - limit} over the ${meta.name} limit` : "Unsent changes"}
            </span>
            <span className="ml-auto flex items-center gap-1.5">
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button size="sm" variant="primary" onClick={requestEdit}>
                <SendIcon className="size-3.5" />
                Send to agent
              </Button>
            </span>
          </>
        ) : (
          <>
            <Button size="sm" variant="ghost" onClick={copy}>
              {copied ? <CheckIcon className="size-3.5 text-ok" /> : <CopyIcon className="size-3.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            {showCampaignLink && post.conversationId ? (
              <Link href={`/campaigns/${post.conversationId}`} className="px-2 text-[12.5px] text-muted hover:text-fg">
                Open campaign
              </Link>
            ) : null}

            <span className="ml-auto flex items-center gap-1.5">
              {status === "published" || status === "partial" ? (
                <span className="flex items-center gap-1.5 px-2 text-[12.5px] text-ok">
                  <CheckIcon className="size-3.5" />
                  {post.publishedAt ? scheduleLabel(post.publishedAt) : "Published"}
                </span>
              ) : status === "cancelled" ? (
                <span className="px-2 text-[12.5px] text-muted">Cancelled</span>
              ) : (
                <>
                  <SchedulePicker
                    value={post.scheduledAt}
                    disabled={!canSchedule(post.status) || busy.schedule || locked}
                    onPick={(iso) => void actions.schedule(post.id, iso)}
                    triggerClassName="flex h-8 items-center gap-1.5 rounded-[10px] border border-edge-strong px-3 text-[13px] text-fg transition-colors hover:bg-hover disabled:opacity-40 data-[popup-open]:bg-hover"
                  >
                    {busy.schedule ? <Loader2Icon className="size-3.5 animate-spin" /> : <CalendarClockIcon className="size-3.5" />}
                    {post.scheduledAt ? scheduleLabel(post.scheduledAt) : "Schedule"}
                  </SchedulePicker>
                  {canPublish(post.status) || publishing ? (
                    <Button size="sm" variant="primary" disabled={locked || over} onClick={() => actions.publish(post.id)}>
                      {publishing ? <Loader2Icon className="size-3.5 animate-spin" /> : <SendIcon className="size-3.5" />}
                      {publishing ? "Posting…" : "Post now"}
                    </Button>
                  ) : null}
                </>
              )}
            </span>
          </>
        )}
      </footer>
    </SpotlightCard>
  )
}
