"use client"

import * as React from "react"
import { ArrowDownIcon, ArrowUpIcon, ChevronLeftIcon, ChevronRightIcon, ImageIcon } from "lucide-react"
import { format } from "date-fns"

import { useAnalyticsPosts } from "@/api/hooks/use-analytics"
import { useMediaItem } from "@/api/hooks/use-media"
import type { AnalyticsPostRow, AnalyticsPostsRange } from "@/api/types"
import { formatMetric } from "@/lib/analytics"
import { cn } from "@/lib/cn"
import { ErrorState, Skeleton } from "@/components/ui/loader"

const RANGES: { value: AnalyticsPostsRange; label: string }[] = [
  { value: "7", label: "7D" },
  { value: "30", label: "30D" },
  { value: "90", label: "90D" },
  { value: "all", label: "All time" },
]
const PAGE_SIZE = 10

export function PillGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full bg-raised p-0.5">
      {options.map((option) => {
        const on = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-7 rounded-full px-3 text-[12.5px] transition-colors",
              on ? "bg-fg text-bg" : "text-fg-soft hover:text-fg",
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

/**
 * Every published post of the account with its latest numbers. Sorted by the
 * platform's primary metric until a column header says otherwise. Key it by
 * account and header range so either change starts it over.
 */
export function PostsTable({
  accountId,
  defaultRange,
  onOpen,
  showMetrics = true,
}: {
  accountId: string
  defaultRange: AnalyticsPostsRange
  onOpen: (variantId: string) => void
  /** Off for platforms without analytics: their columns would all be zeros. */
  showMetrics?: boolean
}) {
  const [range, setRange] = React.useState<AnalyticsPostsRange>(defaultRange)
  const [sort, setSort] = React.useState<{ key?: string; dir: "asc" | "desc" }>({ dir: "desc" })
  const [page, setPage] = React.useState(1)

  const posts = useAnalyticsPosts(accountId, {
    range,
    sort: showMetrics ? sort.key : "date",
    dir: sort.dir,
    page,
    pageSize: PAGE_SIZE,
  })
  const data = posts.data
  const columns = showMetrics ? (data?.columns ?? []) : []

  const sortBy = (key: string) => {
    setPage(1)
    setSort((prev) =>
      data?.sort === key ? { key, dir: prev.dir === "desc" ? "asc" : "desc" } : { key, dir: "desc" },
    )
  }

  const header = (key: string, label: string, align: "left" | "right" = "right") => {
    const active = data?.sort === key
    return (
      <th
        key={key}
        scope="col"
        aria-sort={active ? (data?.dir === "asc" ? "ascending" : "descending") : "none"}
        className={cn("px-3 py-2.5 font-normal whitespace-nowrap", align === "right" ? "text-right" : "text-left")}
      >
        <button
          type="button"
          onClick={() => sortBy(key)}
          className={cn("inline-flex items-center gap-1 transition-colors hover:text-fg", active && "text-fg")}
        >
          {label}
          {active ? (
            data?.dir === "asc" ? <ArrowUpIcon className="size-3" /> : <ArrowDownIcon className="size-3" />
          ) : null}
        </button>
      </th>
    )
  }

  return (
    <section className="rounded-[20px] border border-edge bg-card" aria-labelledby="posts-title">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-edge px-5 py-4">
        <div>
          <h2 id="posts-title" className="text-[15px] text-fg">
            All posts
          </h2>
          <p className="text-[12.5px] text-muted">
            {data ? `${data.total} ${data.total === 1 ? "post" : "posts"} · ` : ""}
            {range === "all" ? "all time" : `last ${range} days`}
          </p>
        </div>
        <PillGroup
          label="Posts published in"
          value={range}
          options={RANGES}
          onChange={(next) => {
            setRange(next)
            setPage(1)
          }}
        />
      </div>

      {posts.isError ? (
        <div className="p-5">
          <ErrorState error={posts.error} title="Couldn’t load posts" onRetry={() => posts.refetch()} />
        </div>
      ) : !data ? (
        <div className="space-y-2 p-5">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-12 rounded-xl" />
          ))}
        </div>
      ) : (
        <>
          <div className={cn("overflow-x-auto transition-opacity", posts.isPlaceholderData && "opacity-60")}>
            <table className="w-full min-w-[640px] text-[13px]">
              <thead>
                <tr className="border-b border-edge text-[12px] text-muted">
                  <th scope="col" className="px-5 py-2.5 text-left font-normal">
                    Post
                  </th>
                  {showMetrics ? header("date", "Published", "left") : (
                    <th scope="col" className="px-3 py-2.5 text-left font-normal">
                      Published
                    </th>
                  )}
                  {columns.map((c) => header(c.key, c.label))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <PostRow
                    key={row.variantId}
                    row={row}
                    columns={columns}
                    sortKey={data.sort}
                    onOpen={() => onOpen(row.variantId)}
                  />
                ))}
                {!data.rows.length ? (
                  <tr>
                    <td colSpan={columns.length + 2} className="px-5 py-10 text-center text-muted">
                      No posts published in this window.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-edge px-5 py-3 text-[12px] text-muted">
            <span className="tabular-nums">
              {data.total ? `${(data.page - 1) * data.pageSize + 1}–${Math.min(data.page * data.pageSize, data.total)} of ${data.total}` : "0 of 0"}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous page"
                disabled={data.page <= 1}
                onClick={() => setPage(data.page - 1)}
                className="flex size-8 items-center justify-center rounded-lg border border-edge text-fg-soft hover:bg-hover disabled:opacity-40"
              >
                <ChevronLeftIcon className="size-4" />
              </button>
              <span className="min-w-20 text-center tabular-nums">
                Page {data.page} of {data.totalPages}
              </span>
              <button
                type="button"
                aria-label="Next page"
                disabled={data.page >= data.totalPages}
                onClick={() => setPage(data.page + 1)}
                className="flex size-8 items-center justify-center rounded-lg border border-edge text-fg-soft hover:bg-hover disabled:opacity-40"
              >
                <ChevronRightIcon className="size-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

function PostRow({
  row,
  columns,
  sortKey,
  onOpen,
}: {
  row: AnalyticsPostRow
  columns: { key: string; kind: "count" | "percent" }[]
  sortKey: string
  onOpen: () => void
}) {
  return (
    <tr onClick={onOpen} className="cursor-pointer border-b border-edge transition-colors last:border-0 hover:bg-hover/60">
      <td className="max-w-[340px] px-5 py-2.5">
        <div className="flex items-center gap-3">
          <Thumb mediaId={row.mediaId} />
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onOpen()
            }}
            className="min-w-0 truncate text-left text-fg hover:underline focus-visible:underline focus-visible:outline-none"
          >
            {row.caption || "(no caption)"}
          </button>
        </div>
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap text-muted">{format(new Date(row.publishedAt), "d MMM yyyy")}</td>
      {columns.map((c) => (
        <td
          key={c.key}
          className={cn("px-3 py-2.5 text-right tabular-nums", c.key === sortKey ? "text-fg" : "text-fg-soft")}
        >
          {formatMetric(row.stats[c.key], c.kind)}
        </td>
      ))}
    </tr>
  )
}

function Thumb({ mediaId }: { mediaId: string | null }) {
  const media = useMediaItem(mediaId ?? undefined)
  const url = media.data?.previewUrl
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element -- presigned storage URL
    <img src={url} alt="" className="size-9 shrink-0 rounded-lg object-cover" />
  ) : (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-raised text-faint">
      {mediaId ? <ImageIcon className="size-4" /> : null}
    </span>
  )
}
