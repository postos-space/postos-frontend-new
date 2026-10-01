"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowRightIcon, CheckIcon, KeyRoundIcon, Loader2Icon, PlugZapIcon, TriangleAlertIcon } from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/api/client"
import { usePosts } from "@/api/hooks/use-posts"
import {
  useConnectFacebookPage,
  useConnectSocial,
  useDisconnectSocial,
  useFacebookPages,
  useSocialAccounts,
} from "@/api/hooks/use-social-accounts"
import type { ConnectablePlatform } from "@/api/services"
import { useScopeContext } from "@/api/scope-context"
import type { SocialAccount } from "@/api/types"
import { cn } from "@/lib/cn"
import { PLATFORM_LIST, PLATFORMS, platformId, type PlatformMeta } from "@/lib/platforms"
import { useStore } from "@/lib/store"
import type { PlatformId } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Modal } from "@/components/ui/dialog"
import { ErrorState, Skeleton, Spinner } from "@/components/ui/loader"
import { TimeAgo } from "@/components/ui/time-ago"
import { PlatformTile } from "@/components/platform-glyph"
import { PageContainer } from "@/components/home/section"
import SpotlightCard from "@/components/reactbits/SpotlightCard"

const REASONS: Record<string, string> = {
  access_denied: "Access wasn’t granted.",
  invalid_state: "The sign-in link expired — try again.",
  missing_code_or_state: "The provider didn’t return a sign-in code.",
  token_exchange_failed: "The provider rejected the sign-in.",
}

function ConnectionsView() {
  const router = useRouter()
  const params = useSearchParams()
  const accounts = useSocialAccounts()
  const posts = usePosts()
  const connect = useConnectSocial()
  const disconnect = useDisconnectSocial()
  const [disconnecting, setDisconnecting] = React.useState<SocialAccount | null>(null)
  // Facebook consent done; the picker stays open until a Page is chosen.
  const pickingPage = params.get("facebook") === "select_page"

  // Coming back from a provider: ?x=connected, ?linkedin=error&reason=…
  React.useEffect(() => {
    const platform = PLATFORM_LIST.find((meta) => params.has(meta.id))
    if (!platform) return
    const result = params.get(platform.id)
    if (result === "select_page") return
    if (result === "connected") toast.success(`${platform.name} connected`)
    else if (result === "error") {
      const reason = params.get("reason") ?? ""
      toast.error(`Couldn’t connect ${platform.name}`, { description: REASONS[reason] ?? reason.replaceAll("_", " ") })
    }
    router.replace("/connections", { scroll: false })
  }, [params, router])

  const all = accounts.data ?? []
  const needsReconnect = all.filter((account) => account.status === "NEEDS_RECONNECT")
  const live = all.filter((account) => account.status === "ACTIVE")
  const queued = (platform: PlatformId) =>
    (posts.data ?? []).filter(
      (post) => post.status === "SCHEDULED" && post.variants.some((variant) => platformId(variant.platform) === platform),
    ).length

  const start = (platform: PlatformId) => {
    if (!PLATFORMS[platform].connectable) return
    connect.mutate(platform as ConnectablePlatform, {
      onError: (error) => toast.error(`Couldn’t start ${PLATFORMS[platform].name} sign-in`, { description: errorMessage(error) }),
    })
  }

  return (
    <PageContainer>
      <ConnectPrompt connected={live.length} loading={accounts.isPending} />

      <p className="max-w-2xl text-[15px] leading-relaxed text-muted">
        Channels the agent can publish to.{" "}
        {accounts.data ? `${live.length} ${live.length === 1 ? "account" : "accounts"} connected.` : null} Connecting opens the
        platform’s own sign-in.
      </p>

      {needsReconnect.length ? (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-warn/30 bg-warn/[0.07] px-4 py-3">
          <TriangleAlertIcon className="size-4 shrink-0 text-warn" />
          <p className="min-w-0 flex-1 text-[13.5px] text-fg-soft">
            <span className="text-fg">
              {needsReconnect.length === 1
                ? `${needsReconnect[0].accountName} (${PLATFORMS[platformId(needsReconnect[0].platform)].name}) needs reconnecting.`
                : `${needsReconnect.length} accounts need reconnecting.`}
            </span>{" "}
            Anything queued for {needsReconnect.length === 1 ? "it" : "them"} will fail until you reauthorize.
          </p>
          <Button
            size="sm"
            variant="secondary"
            disabled={connect.isPending}
            onClick={() => start(platformId(needsReconnect[0].platform))}
          >
            <KeyRoundIcon className="size-3.5" />
            Reconnect
          </Button>
        </div>
      ) : null}

      {accounts.isError ? (
        <ErrorState error={accounts.error} title="Couldn’t load connected accounts" onRetry={() => accounts.refetch()} />
      ) : (
        <div className="stagger mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {PLATFORM_LIST.map((meta) =>
            accounts.isPending ? (
              <Skeleton key={meta.id} className="h-[236px] rounded-[22px]" />
            ) : (
              <ChannelCard
                key={meta.id}
                meta={meta}
                accounts={all.filter((account) => platformId(account.platform) === meta.id && account.status !== "DISCONNECTED")}
                queued={queued(meta.id)}
                connecting={connect.isPending && connect.variables === meta.id}
                onConnect={() => start(meta.id)}
                onDisconnect={setDisconnecting}
              />
            ),
          )}
        </div>
      )}

      <FacebookPagePicker open={pickingPage} onClose={() => router.replace("/connections", { scroll: false })} />

      <Modal
        open={!!disconnecting}
        onOpenChange={(next) => !next && setDisconnecting(null)}
        title={disconnecting ? `Disconnect ${disconnecting.accountName}?` : ""}
        description={
          disconnecting && queued(platformId(disconnecting.platform))
            ? `Queued ${PLATFORMS[platformId(disconnecting.platform)].name} posts will fail until you reconnect.`
            : "Drafts for this channel are kept. You can reconnect any time."
        }
        footer={
          <>
            <Button size="sm" variant="ghost" onClick={() => setDisconnecting(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="danger"
              disabled={disconnect.isPending}
              onClick={() => {
                if (!disconnecting) return
                disconnect.mutate(disconnecting.id, {
                  onSuccess: () => {
                    toast.success(`${disconnecting.accountName} disconnected`)
                    setDisconnecting(null)
                  },
                  onError: (error) => toast.error("Couldn’t disconnect", { description: errorMessage(error) }),
                })
              }}
            >
              {disconnect.isPending ? <Spinner className="size-3.5 border-bad/30 border-t-bad" /> : null}
              {disconnect.isPending ? "Disconnecting…" : "Disconnect"}
            </Button>
          </>
        }
      />
    </PageContainer>
  )
}

/**
 * After onboarding: ask for a channel before the first brief. Stays until the
 * user continues or skips, so it survives the OAuth round trips.
 */
function ConnectPrompt({ connected, loading }: { connected: number; loading: boolean }) {
  const router = useRouter()
  const { client } = useScopeContext()
  const promptFor = useStore((state) => state.connectPromptClientId)
  const setConnectPrompt = useStore((state) => state.setConnectPrompt)
  if (promptFor !== client.id) return null

  const done = connected > 0
  const leave = () => {
    setConnectPrompt(null)
    router.push("/create")
  }
  const steps = [
    { label: `Create ${client.name}`, done: true },
    { label: "Connect a channel", done },
    { label: "Write your first brief", done: false },
  ]

  return (
    <section className="animate-rise-in mb-8 overflow-hidden rounded-[22px] border border-accent/30 bg-[radial-gradient(120%_140%_at_0%_0%,rgb(141_128_255/0.16),transparent_60%)] p-6">
      <p className="text-[12px] tracking-[0.08em] text-accent uppercase">Before your first post</p>
      <h2 className="mt-2 text-[22px] leading-snug tracking-[0.01em] text-fg">
        {done ? "You’re connected — ready to write your first brief" : "Connect the channels you want to post to"}
      </h2>
      <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">
        The agent only drafts, schedules and publishes for accounts connected here. Link at least one — for Instagram, attach
        a JPEG image to the brief.
      </p>

      <ol className="mt-5 flex flex-wrap gap-2">
        {steps.map((step, index) => (
          <li
            key={step.label}
            className={cn(
              "flex h-8 items-center gap-2 rounded-full border px-3 text-[12.5px]",
              step.done ? "border-ok/30 text-fg" : index === 1 ? "border-accent/40 text-fg" : "border-edge text-muted",
            )}
          >
            {step.done ? (
              <CheckIcon className="size-3.5 text-ok" strokeWidth={2.5} />
            ) : (
              <span className="text-[11px] tabular-nums text-faint">{index + 1}</span>
            )}
            {step.label}
          </li>
        ))}
      </ol>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {done ? (
          <Button variant="primary" onClick={leave}>
            Continue to Create
            <ArrowRightIcon className="size-4" />
          </Button>
        ) : (
          <p className="text-[13px] text-fg-soft">
            {loading ? "Checking your accounts…" : "Pick a channel below to open its sign-in."}
          </p>
        )}
        {!done ? (
          <button type="button" onClick={leave} className="ml-auto text-[13px] text-muted underline-offset-4 hover:text-fg hover:underline">
            Skip for now
          </button>
        ) : null}
      </div>
    </section>
  )
}

export default function ConnectionsPage() {
  return (
    <React.Suspense>
      <ConnectionsView />
    </React.Suspense>
  )
}

function ChannelCard({
  meta,
  accounts,
  queued,
  connecting,
  onConnect,
  onDisconnect,
}: {
  meta: PlatformMeta
  accounts: SocialAccount[]
  queued: number
  connecting: boolean
  onConnect: () => void
  onDisconnect: (account: SocialAccount) => void
}) {
  const isConnected = accounts.some((account) => account.status === "ACTIVE")
  const isExpired = !isConnected && accounts.some((account) => account.status === "NEEDS_RECONNECT")
  const label = isConnected ? "connected" : isExpired ? "reconnect" : meta.connectable ? "not connected" : "coming soon"

  return (
    <SpotlightCard
      spotlightColor="rgba(255, 255, 255, 0.06)"
      className={cn(
        "flex flex-col rounded-[22px] border bg-card p-5",
        isExpired ? "border-warn/30" : isConnected ? "border-edge-strong" : "border-edge",
      )}
    >
      <div className="relative flex items-start gap-3.5">
        <PlatformTile platform={meta.id} className="size-11 rounded-xl" glyphClassName="size-5" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[16px] text-fg">
            {meta.name}
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] whitespace-nowrap",
                isConnected ? "bg-ok/12 text-ok" : isExpired ? "bg-warn/15 text-warn" : "bg-edge text-muted",
              )}
            >
              {label}
            </span>
          </p>
          <p className="mt-0.5 truncate text-[13px] text-muted">{meta.audienceNote}</p>
        </div>
      </div>

      <dl className="relative mt-5 grid grid-cols-2 gap-3 text-[12.5px]">
        <div className="rounded-xl bg-panel px-3 py-2.5">
          <dt className="text-faint">Limit</dt>
          <dd className="mt-0.5 text-fg-soft tabular-nums">{meta.limit.toLocaleString()} chars</dd>
        </div>
        <div className="rounded-xl bg-panel px-3 py-2.5">
          <dt className="text-faint">{accounts.length ? "Queued" : "Hashtags"}</dt>
          <dd className="mt-0.5 text-fg-soft">
            {accounts.length ? `${queued} ${queued === 1 ? "post" : "posts"}` : meta.hashtagAdvice}
          </dd>
        </div>
      </dl>

      {accounts.length ? (
        <ul className="relative mt-4 flex flex-col gap-1.5">
          {accounts.map((account) => (
            <li key={account.id} className="flex items-center gap-2.5 rounded-xl border border-edge px-3 py-2">
              {account.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- provider avatar URL
                <img src={account.avatarUrl} alt="" className="size-7 rounded-full object-cover" />
              ) : (
                <span className={cn("size-2 rounded-full", account.status === "ACTIVE" ? "bg-ok" : "bg-warn")} />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] text-fg">{account.accountName}</span>
                <span className="block truncate text-[11.5px] text-muted">
                  {account.status === "NEEDS_RECONNECT" ? (
                    (account.lastError ?? "Needs reconnecting")
                  ) : account.tokenExpiresAt ? (
                    <>
                      {account.accountType === "ORGANIZATION" ? "Page" : "Profile"} · token renews{" "}
                      <TimeAgo iso={account.tokenExpiresAt} />
                    </>
                  ) : account.accountType === "ORGANIZATION" ? (
                    "Page"
                  ) : (
                    "Profile"
                  )}
                </span>
              </span>
              <button
                type="button"
                onClick={() => onDisconnect(account)}
                className="rounded-lg px-2 py-1 text-[12px] text-muted hover:bg-hover hover:text-fg"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="relative mt-auto flex gap-2 pt-5">
        {!meta.connectable ? (
          <Button size="sm" variant="secondary" className="w-full" disabled>
            Not available yet
          </Button>
        ) : (
          <Button
            size="sm"
            variant={isExpired ? "primary" : "secondary"}
            className="w-full"
            disabled={connecting}
            onClick={onConnect}
          >
            {connecting ? (
              <Loader2Icon className="size-3.5 animate-spin" />
            ) : isExpired ? (
              <KeyRoundIcon className="size-3.5" />
            ) : (
              <PlugZapIcon className="size-3.5" />
            )}
            {connecting
              ? "Opening sign-in…"
              : isExpired
                ? "Reconnect"
                : isConnected
                  ? `Add another ${meta.name} account`
                  : `Connect ${meta.name}`}
          </Button>
        )}
      </div>
    </SpotlightCard>
  )
}

/** After Facebook consent: choose which Page to publish as. */
function FacebookPagePicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pages = useFacebookPages(open)
  const connectPage = useConnectFacebookPage()

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title="Choose a Facebook Page"
      description="PostOS publishes as the Page you pick. You can connect more later."
    >
      {pages.isPending ? (
        <div className="flex justify-center py-8">
          <Spinner />
        </div>
      ) : pages.isError ? (
        <ErrorState error={pages.error} title="Couldn’t load your Pages" className="py-6" />
      ) : pages.data.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-muted">No Pages found on that Facebook account.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {pages.data.map((page) => {
            const busy = connectPage.isPending && connectPage.variables === page.pageId
            return (
              <li key={page.pageId}>
                <button
                  type="button"
                  disabled={connectPage.isPending}
                  onClick={() =>
                    connectPage.mutate(page.pageId, {
                      onSuccess: () => {
                        toast.success(`${page.name} connected`)
                        onClose()
                      },
                      onError: (error) => toast.error("Couldn’t connect that Page", { description: errorMessage(error) }),
                    })
                  }
                  className="flex w-full items-center gap-3 rounded-xl border border-edge px-3 py-2.5 text-left transition-colors hover:bg-hover disabled:opacity-60"
                >
                  {page.pictureUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- provider avatar URL
                    <img src={page.pictureUrl} alt="" className="size-8 rounded-lg object-cover" />
                  ) : (
                    <PlatformTile platform="facebook" className="size-8 rounded-lg" glyphClassName="size-4" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] text-fg">{page.name}</span>
                    {page.category ? <span className="block truncate text-[12px] text-muted">{page.category}</span> : null}
                  </span>
                  {busy ? <Loader2Icon className="size-4 animate-spin text-muted" /> : null}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Modal>
  )
}
