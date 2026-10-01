"use client"

import { ArrowDownRightIcon, ArrowRightIcon, ArrowUpRightIcon, InfoIcon } from "lucide-react"

import type { AnalyticsOverview, DerivedMetric, MetricCard } from "@/api/types"
import { deltaTone, formatDelta, formatMetric } from "@/lib/analytics"
import { cn } from "@/lib/cn"
import { Sparkline } from "./charts"

/** % change vs the previous window. Arrow + sign carry the direction, colour only reinforces it. */
export function DeltaChip({ delta, range, className }: { delta: number; range: number; className?: string }) {
  const tone = deltaTone(delta)
  const Icon = tone === "up" ? ArrowUpRightIcon : tone === "down" ? ArrowDownRightIcon : ArrowRightIcon
  return (
    <span
      title={`vs the previous ${range} days`}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11.5px] font-medium tabular-nums",
        tone === "up" && "bg-ok/12 text-ok",
        tone === "down" && "bg-bad/12 text-bad",
        tone === "flat" && "bg-raised text-muted",
        className,
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {formatDelta(delta)}
      <span className="sr-only"> vs the previous {range} days</span>
    </span>
  )
}

/** Says how a value was produced when the platform didn't report it as shown. */
function calcNote(derived: DerivedMetric) {
  if (derived.estimated && derived.averaged) return "Daily average, estimated from per-post counts"
  if (derived.estimated) return "Estimated from per-post counts"
  if (derived.averaged) return "Daily average"
  return null
}

export function StatCard({ card, range }: { card: MetricCard; range: number }) {
  const note = calcNote(card.derived)
  return (
    <div className="flex h-full flex-col justify-between gap-3 rounded-[20px] border border-edge bg-card p-4">
      <div>
        <div className="text-[13px] text-fg-soft">{card.label}</div>
        {note ? <div className="mt-0.5 text-[11.5px] text-faint">{note}</div> : null}
      </div>
      <div className="flex items-end justify-between gap-2">
        <span className="text-[28px] leading-none font-semibold tracking-[-0.02em] text-fg">
          {formatMetric(card.derived.value, card.derived.kind)}
        </span>
        <DeltaChip delta={card.derived.delta} range={range} />
      </div>
      <Sparkline series={card.derived.series} />
    </div>
  )
}

export function EngagementCard({
  engagement,
  range,
  platformName,
}: {
  engagement: NonNullable<AnalyticsOverview["engagement"]>
  range: number
  platformName: string
}) {
  return (
    <div className="flex h-full flex-wrap gap-5 rounded-[20px] border border-edge bg-card p-5">
      <div className="flex min-w-[180px] flex-[1_1_200px] flex-col justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] text-fg-soft">Engagement rate</span>
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] tracking-[0.02em] text-accent">
              Calculated by PostOS
            </span>
          </div>
          <div className="mt-3 flex items-end gap-3">
            <span className="text-[40px] leading-[0.95] font-semibold tracking-[-0.02em] text-fg">
              {formatMetric(engagement.rate.value, "percent")}
            </span>
            <DeltaChip delta={engagement.rate.delta} range={range} className="mb-1" />
          </div>
        </div>
        <div>
          <Sparkline series={engagement.rate.series} height={40} />
          <p className="mt-2 text-[11.5px] leading-snug text-faint">
            {engagement.formula
              ? `${engagement.formula}. Not reported by ${platformName}.`
              : "Not enough data to calculate yet."}
          </p>
        </div>
      </div>

      <div className="hidden w-px self-stretch bg-edge sm:block" />

      <div className="grid flex-[1_1_240px] grid-cols-2 content-center gap-2.5">
        {engagement.parts.map((part) => (
          <div key={part.metric} className="rounded-2xl border border-edge bg-raised/50 px-3.5 py-3">
            <div className="text-[11.5px] text-muted">{part.label}</div>
            <div className="mt-1.5 flex items-baseline justify-between gap-2">
              <span className="text-[17px] font-semibold text-fg">{formatMetric(part.derived.value, part.derived.kind)}</span>
              <DeltaChip delta={part.derived.delta} range={range} />
            </div>
            {part.derived.estimated ? <div className="mt-1 text-[10.5px] text-faint">Estimated</div> : null}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Follower total and growth, shown in the page header. */
export function FollowerSummary({ followers, range }: { followers: NonNullable<AnalyticsOverview["followers"]>; range: number }) {
  return (
    <div className="flex items-center gap-5">
      <div>
        <div className="text-[11px] tracking-[0.05em] text-faint uppercase">Followers</div>
        <div className="text-[16px] font-semibold text-fg">{formatMetric(followers.total, "count")}</div>
      </div>
      {followers.growth ? (
        <>
          <div className="h-8 w-px bg-edge" />
          <div>
            <div className="text-[11px] tracking-[0.05em] text-faint uppercase">New followers</div>
            <div className="flex items-center gap-2">
              <span
                className="text-[16px] font-semibold text-fg"
                title={followers.growth.estimated ? "Calculated by PostOS from the change in follower totals" : undefined}
              >
                +{formatMetric(followers.growth.value, "count")}
              </span>
              <DeltaChip delta={followers.growth.delta} range={range} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}

export function CalculatedNote({ text }: { text: string }) {
  return (
    <p className="flex items-start gap-1.5 text-[12px] leading-relaxed text-faint">
      <InfoIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      {text}
    </p>
  )
}
