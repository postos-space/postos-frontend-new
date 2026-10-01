"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowUpRightIcon,
  BanIcon,
  CalendarClockIcon,
  CheckIcon,
  CircleCheckIcon,
  CopyIcon,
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
import { useSocialAccounts } from "@/api/hooks/use-social-accounts"
import { useScopeContext } from "@/api/scope-context"
import type { PostDetail, PostDetailVariant, PostStatus } from "@/api/types"
import { cn } from "@/lib/cn"
import { scheduleLabel } from "@/lib/format"
import { PLATFORMS, platformId } from "@/lib/platforms"
import { STATUS_LABEL, canCancel, canPublish, canSchedule, canUnschedule, explainIssue, uiStatus, type UiStatus } from "@/lib/posts"
import { Button } from "@/components/ui/button"
import { ErrorState, Skeleton } from "@/components/ui/loader"
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu"
import { PlatformGlyph, PlatformTile } from "@/components/platform-glyph"
import RubberSegment from "@/components/reactbits/RubberSegment"
import { PostPreview } from "./previews"
import { Avatar, PreviewEditProvider, type PreviewMedia, type PreviewPost } from "./previews/shared"
import { FeedStage } from "./previews/stage"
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

  if (post.isPending) {
    return (
      <div className="rounded-[20px] border border-edge bg-card p-2">
        <div className="flex items-center gap-2 px-2 pt-1 pb-3">
          <Skeleton className="h-7 w-24 rounded-lg" />
          <Skeleton className="h-4 w-32 rounded-md" />
        </div>
        <Skeleton className="h-[300px] rounded-[14px]" />
        <Skeleton className="mx-2 mt-3 mb-2 h-8 w-40 rounded-lg" />
      </div>
    )
  }
  if (post.isError) {
    return (
      <div className="rounded-[20px] border border-edge bg-card">
        <ErrorState error={post.error} title="Couldn’t load this post" onRetry={() => post.refetch()} className="py-10" />
      </div>
    )
  }
  return <LoadedPostCard post={post.data} preview={preview.data} showCampaignLink={showCampaignLink} />
}

const footerButton =
  "flex h-8 items-center gap-1.5 rounded-[10px] border border-edge-strong px-3 text-[13px] text-fg transition-colors hover:bg-hover disabled:opacity-40 data-[popup-open]:bg-hover"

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
  const accounts = useSocialAccounts()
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
  const account = accounts.data?.find(
    (item) => item.platform === variant.platform && item.accountName === variant.accountName,
  )
  const status = uiStatus(post.status)
  const busy = {
    publish: actions.pending.publish === post.id,
    schedule: actions.pending.schedule === post.id,
    unschedule: actions.pending.unschedule === post.id,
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
    ...(variantPreview?.errors.map((error) => explainIssue(error, meta.name)) ?? []),
    ...(variantError(variant) ? [variantError(variant)!] : []),
  ]
  const liveUrl = variant.externalPostUrl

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
    <article
      className={cn(
        "rounded-[20px] border bg-card p-2 transition-[border-color,box-shadow] duration-200",
        editing
          ? "border-accent/45 shadow-[0_0_0_4px_rgb(141_128_255/0.08)]"
          : status === "failed" || problems.length
            ? "border-bad/30"
            : "border-edge",
      )}
    >
      {/* Where it posts, and as whom */}
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 px-2 pt-1 pb-2.5">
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
          <span className="flex items-center gap-2 text-[14px] text-fg">
            <PlatformTile platform={platform} className="size-7 rounded-lg" glyphClassName="size-3.5" />
            {meta.name}
          </span>
        )}
        <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-muted">
          as
          <Avatar name={variant.accountName} src={account?.avatarUrl} size={16} />
          <span className="truncate text-fg-soft">{variant.accountName}</span>
        </span>
        <span className="ml-auto flex items-center gap-1">
          <StatusBadge status={post.status} />
          <Menu>
            <MenuTrigger
              aria-label="More post actions"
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
              {liveUrl ? (
                <MenuItem onClick={() => window.open(liveUrl, "_blank", "noopener")}>
                  <ArrowUpRightIcon />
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
                  Unschedule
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

      {/* The draft, on its feed */}
      <div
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
        <PreviewEditProvider value={{ editing, value: draft, onChange: setDraft }}>
          <FeedStage platform={platform}>
            <PostPreview
              post={previewPost}
              assets={assets}
              accountName={variant.accountName}
              avatarUrl={account?.avatarUrl}
              isOrganization={account?.accountType === "ORGANIZATION"}
              brandName={client.name}
            />
          </FeedStage>
        </PreviewEditProvider>
      </div>

      {/* Checks: length and the network's rules */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-2 pt-3">
        <span className="flex items-center gap-2">
          <span className="h-1 w-16 overflow-hidden rounded-full bg-edge">
            <span
              className={cn("block h-full rounded-full transition-all duration-300", over ? "bg-bad" : near ? "bg-warn" : "bg-fg-soft")}
              style={{ width: `${Math.max(3, ratio * 100)}%` }}
            />
          </span>
          <span className={cn("font-mono text-[11.5px] tabular-nums", over ? "text-bad" : "text-muted")}>
            {length.toLocaleString()} / {limit.toLocaleString()}
          </span>
        </span>
        {problems.length === 0 && !over ? (
          <span className="flex items-center gap-1.5 text-[12.5px] text-muted">
            <CircleCheckIcon className="size-3.5 text-ok" />
            Meets {meta.name}’s rules
          </span>
        ) : null}
      </div>
      {problems.length ? (
        <div role="alert" className="mx-2 mt-2.5 flex items-start gap-2 rounded-xl bg-bad/10 px-3 py-2.5 text-[13px] text-bad">
          <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" />
          <ul className="flex-1 space-y-0.5">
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

      {/* The one next step for this state */}
      <footer className="mt-3 flex flex-wrap items-center gap-2 border-t border-edge px-2 pt-2.5 pb-1">
        {editing ? (
          <>
            <span className={cn("text-[12.5px]", over ? "text-bad" : "text-muted")}>
              {over ? `${length - limit} characters over ${meta.name}’s limit` : "Edit in place — the agent drafts a revised post"}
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
        ) : status === "published" || status === "partial" ? (
          <>
            <span className="flex items-center gap-1.5 text-[13px] text-ok">
              <CheckIcon className="size-3.5" />
              {status === "partial" ? "Partly published" : "Published"}
              {post.publishedAt ? <span className="text-muted"> · {scheduleLabel(post.publishedAt)}</span> : null}
            </span>
            <span className="ml-auto flex items-center gap-1.5">
              <CampaignLink show={showCampaignLink} conversationId={post.conversationId} />
              {liveUrl ? (
                <a href={liveUrl} target="_blank" rel="noopener" className={footerButton}>
                  View on {meta.name}
                  <ArrowUpRightIcon className="size-3.5" />
                </a>
              ) : null}
            </span>
          </>
        ) : status === "cancelled" ? (
          <span className="text-[13px] text-muted">Cancelled — this post won’t go out.</span>
        ) : publishing ? (
          <span className="flex items-center gap-2 text-[13px] text-accent">
            <Loader2Icon className="size-3.5 animate-spin" />
            Publishing to {meta.name}…
          </span>
        ) : status === "scheduled" && post.scheduledAt ? (
          <>
            <span className="flex items-center gap-1.5 text-[13px] text-fg">
              <CalendarClockIcon className="size-3.5 text-accent" />
              Goes out {scheduleLabel(post.scheduledAt)}
            </span>
            <span className="ml-auto flex items-center gap-1.5">
              <CampaignLink show={showCampaignLink} conversationId={post.conversationId} />
              <Button size="sm" variant="ghost" disabled={busy.unschedule} onClick={() => actions.unschedule(post.id)}>
                Unschedule
              </Button>
              <SchedulePicker
                value={post.scheduledAt}
                disabled={busy.schedule}
                onPick={(iso) => void actions.schedule(post.id, iso)}
                triggerClassName={footerButton}
              >
                {busy.schedule ? <Loader2Icon className="size-3.5 animate-spin" /> : null}
                Reschedule
              </SchedulePicker>
            </span>
          </>
        ) : canPublish(post.status) ? (
          <>
            <Button size="sm" variant="ghost" onClick={copy}>
              {copied ? <CheckIcon className="size-3.5 text-ok" /> : <CopyIcon className="size-3.5" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            {post.conversationId ? (
              <Button size="sm" variant="ghost" onClick={startEditing}>
                <PencilIcon className="size-3.5" />
                Edit
              </Button>
            ) : null}
            <span className="ml-auto flex items-center gap-1.5">
              <CampaignLink show={showCampaignLink} conversationId={post.conversationId} />
              <SchedulePicker
                value={post.scheduledAt}
                disabled={!canSchedule(post.status) || busy.schedule || locked || over || problems.length > 0}
                onPick={(iso) => void actions.schedule(post.id, iso)}
                triggerClassName={footerButton}
              >
                {busy.schedule ? <Loader2Icon className="size-3.5 animate-spin" /> : <CalendarClockIcon className="size-3.5" />}
                Schedule
              </SchedulePicker>
              <Button
                size="sm"
                variant="primary"
                disabled={locked || over || problems.length > 0}
                onClick={() => actions.publish(post.id)}
              >
                <SendIcon className="size-3.5" />
                Publish now
              </Button>
            </span>
          </>
        ) : (
          <span className="text-[13px] text-muted">
            {status === "failed" ? "This post didn’t go out. Ask the agent for a new draft." : "The agent is still working on this draft."}
          </span>
        )}
      </footer>
    </article>
  )
}

function CampaignLink({ show, conversationId }: { show: boolean; conversationId: string | null }) {
  if (!show || !conversationId) return null
  return (
    <Link href={`/campaigns/${conversationId}`} className="px-2 text-[12.5px] text-muted hover:text-fg">
      Open campaign
    </Link>
  )
}
