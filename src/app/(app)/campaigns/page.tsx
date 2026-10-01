"use client"

import * as React from "react"
import Link from "next/link"
import { FolderPlusIcon, MessageSquareTextIcon, SearchIcon } from "lucide-react"

import { useConversations } from "@/api/hooks/use-conversations"
import type { ConversationListItem } from "@/api/types"
import { historyBucket } from "@/lib/format"
import { ButtonLink } from "@/components/ui/button"
import { Input } from "@/components/ui/field"
import { ErrorState, Skeleton } from "@/components/ui/loader"
import { TimeAgo } from "@/components/ui/time-ago"
import SpotlightCard from "@/components/reactbits/SpotlightCard"
import { CampaignMenu } from "@/components/campaign/campaign-menu"
import { PageContainer } from "@/components/home/section"

export default function CampaignsPage() {
  const conversations = useConversations()
  const [query, setQuery] = React.useState("")
  const all = React.useMemo(() => conversations.data ?? [], [conversations.data])

  // Grouped by recency; the API returns them most recently updated first.
  const groups = React.useMemo(() => {
    const needle = query.trim().toLowerCase()
    const matching = all.filter((item) =>
      needle ? `${item.title ?? ""} ${item.lastMessagePreview ?? ""}`.toLowerCase().includes(needle) : true,
    )
    const buckets = new Map<string, ConversationListItem[]>()
    for (const item of matching) {
      const bucket = historyBucket(item.updatedAt)
      buckets.set(bucket, [...(buckets.get(bucket) ?? []), item])
    }
    return [...buckets.entries()]
  }, [all, query])

  return (
    <PageContainer>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-faint" />
          <Input
            aria-label="Search campaigns"
            placeholder="Search campaigns"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="pl-10"
          />
        </div>
        {conversations.data ? (
          <span className="text-[13px] text-muted">
            {all.length} {all.length === 1 ? "campaign" : "campaigns"}
          </span>
        ) : null}
        <ButtonLink href="/create" variant="secondary" className="ml-auto">
          <FolderPlusIcon className="size-4" />
          New campaign
        </ButtonLink>
      </div>

      {conversations.isPending ? (
        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-[196px] rounded-[22px]" />
          ))}
        </div>
      ) : conversations.isError ? (
        <ErrorState error={conversations.error} title="Couldn’t load campaigns" onRetry={() => conversations.refetch()} />
      ) : groups.length === 0 ? (
        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <p className="text-[16px] text-fg">{all.length ? "Nothing matches that search" : "No campaigns yet"}</p>
          <p className="text-[13.5px] text-muted">
            {all.length ? "Try a different word from the brief." : "Ask the agent for a post and it lands here."}
          </p>
          {all.length ? null : (
            <ButtonLink href="/create" variant="primary" size="sm" className="mt-2">
              Start a campaign
            </ButtonLink>
          )}
        </div>
      ) : (
        groups.map(([label, items]) => (
          <section key={label} className="mt-10">
            <h2 className="mb-4 text-[15px] tracking-[0.02em] text-muted">{label}</h2>
            <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => (
                <CampaignCard key={item.id} conversation={item} />
              ))}
            </div>
          </section>
        ))
      )}
    </PageContainer>
  )
}

function CampaignCard({ conversation }: { conversation: ConversationListItem }) {
  const title = conversation.title || "Untitled campaign"
  return (
    <SpotlightCard
      spotlightColor="rgba(255, 255, 255, 0.07)"
      className="group rounded-[22px] border border-edge bg-card transition-colors hover:border-edge-strong"
    >
      <div className="relative flex h-24 items-end overflow-hidden border-b border-edge bg-[radial-gradient(120%_120%_at_0%_0%,color-mix(in_srgb,var(--app-accent)_20%,var(--app-card))_0%,var(--app-panel)_60%)] p-4">
        <MessageSquareTextIcon className="size-6 text-fg-soft/70 transition-transform duration-500 group-hover:scale-110" />
      </div>
      <div className="relative p-4">
        <Link
          href={`/campaigns/${conversation.id}`}
          className="block pr-8 text-[15.5px] leading-snug text-fg after:absolute after:inset-0 after:-top-24 after:content-[''] focus-visible:outline-none"
        >
          {title}
        </Link>
        <p className="mt-1 text-[12.5px] text-muted">Updated <TimeAgo iso={conversation.updatedAt} /></p>
        {conversation.lastMessagePreview ? (
          <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-fg-soft">{conversation.lastMessagePreview}</p>
        ) : null}
        <CampaignMenu conversationId={conversation.id} title={title} className="absolute top-3 right-3 z-10" />
      </div>
    </SpotlightCard>
  )
}
