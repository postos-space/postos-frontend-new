"use client"

import * as React from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChartNoAxesColumnIcon, KeyRoundIcon, PlugZapIcon, RadarIcon, TriangleAlertIcon } from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import { useAnalyticsAccounts, useAnalyticsOverview } from "@/api/hooks/use-analytics"
import { useConnectSocial } from "@/api/hooks/use-social-accounts"
import type { ConnectablePlatform } from "@/api/services"
import type { AnalyticsAccount, AnalyticsOverview, AnalyticsRange } from "@/api/types"
import { PLATFORMS, platformId } from "@/lib/platforms"
import { Button, ButtonLink } from "@/components/ui/button"
import { ErrorState, Skeleton } from "@/components/ui/loader"
import { TimeAgo } from "@/components/ui/time-ago"
import { PageContainer } from "@/components/home/section"
import { AccountSwitcher } from "@/components/analytics/account-switcher"
import { CalculatedNote, EngagementCard, FollowerSummary, StatCard } from "@/components/analytics/cards"
import { PostDrawer } from "@/components/analytics/post-drawer"
import { PillGroup, PostsTable } from "@/components/analytics/posts-table"
import { TrendPanel } from "@/components/analytics/trend-panel"

const RANGES: { value: `${AnalyticsRange}`; label: string }[] = [
  { value: "7", label: "7D" },
  { value: "30", label: "30D" },
  { value: "90", label: "90D" },
]

function parseRange(value: string | null): AnalyticsRange {
  return value === "7" || value === "90" ? (Number(value) as AnalyticsRange) : 30
}

/** The account to land on: one with synced numbers if any, then any that can have them, else the first. */
function preferredAccount(accounts: AnalyticsAccount[]) {
  const working = accounts.filter((a) => !a.unavailable && a.status === "ACTIVE")
  return working.find((a) => a.lastSyncedAt) ?? working[0] ?? accounts.find((a) => !a.unavailable) ?? accounts[0]
}

function AnalyticsView() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const accounts = useAnalyticsAccounts()
  const range = parseRange(params.get("range"))
  const [openPost, setOpenPost] = React.useState<string | null>(null)

  const list = accounts.data ?? []
  const requested = list.find((a) => a.id === params.get("account"))
  const active = requested ?? (list.length ? preferredAccount(list) : undefined)
  const overview = useAnalyticsOverview(active?.id, range)

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString())
    next.set(key, value)
    router.replace(`${pathname}?${next.toString()}`, { scroll: false })
  }

  if (accounts.isError) {
    return (
      <PageContainer>
        <ErrorState error={accounts.error} title="Couldn’t load analytics" onRetry={() => accounts.refetch()} />
      </PageContainer>
    )
  }
  if (accounts.isPending) {
    return (
      <PageContainer>
        <Skeleton className="h-14 w-72 rounded-full" />
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-40 rounded-[20px]" />
          ))}
        </div>
        <Skeleton className="mt-4 h-80 rounded-[20px]" />
      </PageContainer>
    )
  }
  if (!active) return <NoAccounts />

  const data = overview.data?.account.id === active.id ? overview.data : undefined
  const ready = data?.state === "READY" ? data : undefined

  return (
    <PageContainer>
      <p className="max-w-2xl text-[15px] leading-relaxed text-muted">
        How each connected channel is performing.
        {data?.capturedAt ? (
          <>
            {" "}
            Updated <TimeAgo iso={data.capturedAt} />.
          </>
        ) : null}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-edge pb-5">
        <div className="flex flex-wrap items-center gap-5">
          <AccountSwitcher accounts={list} active={active} onSelect={(id) => setParam("account", id)} />
          {ready?.followers ? <FollowerSummary followers={ready.followers} range={range} /> : null}
        </div>
        {active.unavailable ? null : (
          <PillGroup label="Date range" value={`${range}`} options={RANGES} onChange={(value) => setParam("range", value)} />
        )}
      </div>

      {active.status === "NEEDS_RECONNECT" || active.needsReconnect ? <ReconnectBanner account={active} /> : null}

      <div className="mt-6">
        {overview.isError ? (
          <ErrorState error={overview.error} title="Couldn’t load analytics" onRetry={() => overview.refetch()} />
        ) : !data ? (
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-40 rounded-[20px]" />
            ))}
          </div>
        ) : data.state === "UNAVAILABLE" ? (
          <div className="flex flex-col gap-5">
            <Unavailable account={active} />
            <PostsTable key={active.id} accountId={active.id} defaultRange="all" onOpen={setOpenPost} showMetrics={false} />
          </div>
        ) : data.state === "AWAITING_FIRST_SYNC" ? (
          <AwaitingSync account={active} />
        ) : (
          <Dashboard overview={data} range={range} onOpenPost={setOpenPost} />
        )}
      </div>

      <PostDrawer variantId={openPost} onClose={() => setOpenPost(null)} />
    </PageContainer>
  )
}

function Dashboard({
  overview,
  range,
  onOpenPost,
}: {
  overview: AnalyticsOverview
  range: AnalyticsRange
  onOpenPost: (variantId: string) => void
}) {
  const platformName = PLATFORMS[platformId(overview.account.platform)].name
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-4">
        {overview.cards.map((card) => (
          <div key={card.metric} className="min-w-[200px] flex-[1_1_200px]">
            <StatCard card={card} range={range} />
          </div>
        ))}
        {overview.engagement ? (
          <div className="min-w-[min(100%,440px)] flex-[2_1_440px]">
            <EngagementCard engagement={overview.engagement} range={range} platformName={platformName} />
          </div>
        ) : null}
      </div>
      {overview.calculatedNote ? <CalculatedNote text={overview.calculatedNote} /> : null}
      {overview.chart ? <TrendPanel key={overview.account.id} chart={overview.chart} range={range} /> : null}
      <PostsTable
        key={`${overview.account.id}-${range}`}
        accountId={overview.account.id}
        defaultRange={`${range}`} onOpen={onOpenPost} />
    </div>
  )
}

function ReconnectBanner({ account }: { account: AnalyticsAccount }) {
  const connect = useConnectSocial()
  const meta = PLATFORMS[platformId(account.platform)]
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-warn/30 bg-warn/[0.07] px-4 py-3">
      <TriangleAlertIcon className="size-4 shrink-0 text-warn" aria-hidden="true" />
      {account.status === "NEEDS_RECONNECT" ? (
        <p className="min-w-0 flex-1 text-[13.5px] text-fg-soft">
          <span className="text-fg">{account.accountName}’s connection has expired.</span> Reconnect it to resume
          analytics and publishing.
        </p>
      ) : (
        <p className="min-w-0 flex-1 text-[13.5px] text-fg-soft">
          <span className="text-fg">Reconnect {account.accountName} to see all of its analytics.</span>{" "}
          {meta.name} needs a permission PostOS didn’t ask for when it was connected. Publishing isn’t affected.
        </p>
      )}
      {meta.connectable ? (
        <Button
          size="sm"
          variant="secondary"
          disabled={connect.isPending}
          onClick={() =>
            connect.mutate(meta.id as ConnectablePlatform, {
              onError: (error) => toast.error(`Couldn’t start ${meta.name} sign-in`, { description: errorMessage(error) }),
            })
          }
        >
          <KeyRoundIcon className="size-3.5" />
          Reconnect
        </Button>
      ) : null}
    </div>
  )
}

function StatePanel({
  icon: Icon,
  title,
  children,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center rounded-[20px] border border-edge bg-card px-6 py-14 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
        <Icon className="size-6" />
      </span>
      <h2 className="mt-5 text-[18px] text-fg">{title}</h2>
      <div className="mt-2 max-w-md text-[14px] leading-relaxed text-muted">{children}</div>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  )
}

function AwaitingSync({ account }: { account: AnalyticsAccount }) {
  if (account.status === "NEEDS_RECONNECT") {
    return (
      <StatePanel icon={KeyRoundIcon} title={`No analytics for ${account.accountName} yet`}>
        PostOS can’t read this account until it’s reconnected. Numbers start arriving within about 15 minutes after
        that.
      </StatePanel>
    )
  }
  return (
    <StatePanel
      icon={RadarIcon}
      title={`${account.accountName} is connected`}
      action={
        <ButtonLink href="/create" variant="primary" size="sm">
          Create a post
        </ButtonLink>
      }
    >
      PostOS reads analytics in the background. Account numbers arrive within about 15 minutes of connecting, and each
      new post’s numbers within an hour of publishing.
    </StatePanel>
  )
}

function Unavailable({ account }: { account: AnalyticsAccount }) {
  return (
    <StatePanel icon={ChartNoAxesColumnIcon} title={`No analytics for ${account.accountName}`}>
      {account.unavailable?.message} Its published posts are listed below.
    </StatePanel>
  )
}

function NoAccounts() {
  return (
    <PageContainer>
      <StatePanel
        icon={PlugZapIcon}
        title="Connect a channel to see analytics"
        action={
          <ButtonLink href="/connections" variant="primary" size="sm">
            Connect a channel
          </ButtonLink>
        }
      >
        Reach, views, engagement and follower growth for every account you publish to, refreshed automatically.
      </StatePanel>
    </PageContainer>
  )
}

export default function AnalyticsPage() {
  return (
    <React.Suspense>
      <AnalyticsView />
    </React.Suspense>
  )
}
