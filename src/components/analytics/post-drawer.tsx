"use client"

import { Dialog as Base } from "@base-ui/react/dialog"
import { ExternalLinkIcon, XIcon } from "lucide-react"
import { format } from "date-fns"

import { useAnalyticsPost } from "@/api/hooks/use-analytics"
import { useMediaItem } from "@/api/hooks/use-media"
import { formatMetric } from "@/lib/analytics"
import { cn } from "@/lib/cn"
import { PLATFORMS, platformId } from "@/lib/platforms"
import { ErrorState, Skeleton } from "@/components/ui/loader"
import { TimeAgo } from "@/components/ui/time-ago"
import { AccountAvatar } from "./account-switcher"
import { Sparkline } from "./charts"

/** Slide-over with one post's copy, media and per-metric history. */
export function PostDrawer({ variantId, onClose }: { variantId: string | null; onClose: () => void }) {
  return (
    <Base.Root open={!!variantId} onOpenChange={(open) => !open && onClose()}>
      <Base.Portal>
        <Base.Backdrop className="fixed inset-0 z-50 bg-black/50 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Base.Popup className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col border-l border-edge-strong bg-card text-fg shadow-[0_0_80px_-20px_var(--app-shadow)] outline-none transition-transform duration-200 data-[ending-style]:translate-x-full data-[starting-style]:translate-x-full">
          {variantId ? <DrawerBody variantId={variantId} /> : null}
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  )
}

function DrawerBody({ variantId }: { variantId: string }) {
  const post = useAnalyticsPost(variantId)
  const data = post.data
  const meta = data ? PLATFORMS[platformId(data.account.platform)] : null
  const media = useMediaItem(data?.mediaIds[0])

  return (
    <>
      <div className="flex items-center gap-3 border-b border-edge px-5 py-4">
        {data ? <AccountAvatar account={data.account} /> : <Skeleton className="size-9 rounded-full" />}
        <div className="min-w-0 flex-1">
          <Base.Title className="truncate text-[14px] text-fg">{data?.account.accountName ?? "Post"}</Base.Title>
          <div className="text-[12px] text-muted">{meta?.name ?? " "}</div>
        </div>
        <Base.Close
          aria-label="Close"
          className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-hover hover:text-fg"
        >
          <XIcon className="size-4" />
        </Base.Close>
      </div>

      <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-5 py-5">
        {post.isError ? (
          <ErrorState error={post.error} title="Couldn’t load this post" onRetry={() => post.refetch()} />
        ) : !data ? (
          <div className="space-y-3">
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-40 rounded-xl" />
          </div>
        ) : (
          <>
            {media.data?.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- presigned storage URL
              <img src={media.data.previewUrl} alt="" className="mb-4 max-h-64 w-full rounded-2xl bg-raised object-cover" />
            ) : null}

            <div className="mb-1.5 text-[11px] tracking-[0.06em] text-faint uppercase">Post copy</div>
            <Base.Description className="text-[14px] leading-relaxed whitespace-pre-wrap text-fg">
              {data.caption || "(no caption)"}
            </Base.Description>
            <p className="mt-3 border-b border-edge pb-4 text-[12px] text-muted">
              Published {format(new Date(data.publishedAt), "d MMM yyyy, HH:mm")} · <TimeAgo iso={data.publishedAt} />
            </p>

            {data.account.unavailable ? (
              <p className="mt-4 text-[13px] text-muted">{data.account.unavailable.message}</p>
            ) : (
              <>
                <div className="mt-4 mb-2.5 flex items-baseline justify-between">
                  <span className="text-[11px] tracking-[0.06em] text-faint uppercase">Performance</span>
                  <span className="text-[11.5px] text-faint">
                    {data.syncedAt ? (
                      <>
                        Updated <TimeAgo iso={data.syncedAt} />
                      </>
                    ) : (
                      "Waiting for the first sync"
                    )}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {data.tiles.map((tile) => (
                    <div
                      key={tile.key}
                      className={cn(
                        "rounded-2xl border px-3.5 py-3",
                        tile.isPrimary ? "border-transparent bg-accent-soft" : "border-edge bg-raised/40",
                      )}
                    >
                      <div className={cn("text-[11.5px]", tile.isPrimary ? "text-accent" : "text-muted")}>{tile.label}</div>
                      <div className="mt-1 text-[20px] font-semibold tracking-[-0.01em] text-fg">
                        {formatMetric(tile.value, tile.kind)}
                      </div>
                      {tile.history.length > 1 ? (
                        <Sparkline series={tile.history.map((p) => p.value)} height={24} className="mt-1.5" />
                      ) : null}
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11.5px] leading-snug text-faint">
                  Lifetime totals as of the last sync. Engagement rate is calculated by PostOS.
                </p>
              </>
            )}
          </>
        )}
      </div>

      {data?.externalPostUrl ? (
        <div className="border-t border-edge px-5 py-3">
          <a
            href={data.externalPostUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-edge-strong px-3.5 text-[13px] text-fg transition-colors hover:bg-hover"
          >
            View on {meta?.name}
            <ExternalLinkIcon className="size-3.5" />
          </a>
        </div>
      ) : null}
    </>
  )
}
