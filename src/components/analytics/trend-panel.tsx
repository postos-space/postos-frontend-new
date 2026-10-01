"use client"

import * as React from "react"
import { ChartAreaIcon, TableIcon } from "lucide-react"

import type { AnalyticsOverview } from "@/api/types"
import { formatMetric, shortDay } from "@/lib/analytics"
import { cn } from "@/lib/cn"
import { DeltaChip } from "./cards"
import { TrendChart } from "./charts"

/** The big daily chart with a chip per metric, and the same numbers as a table. */
export function TrendPanel({ chart, range }: { chart: NonNullable<AnalyticsOverview["chart"]>; range: number }) {
  const [selected, setSelected] = React.useState(chart.defaultMetric)
  const [asTable, setAsTable] = React.useState(false)
  const current = chart.metrics.find((m) => m.metric === selected) ?? chart.metrics[0]
  if (!current) return null
  const { derived } = current

  return (
    <section className="rounded-[20px] border border-edge bg-card p-5" aria-labelledby="trend-title">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <h2 id="trend-title" className="text-[13px] text-fg-soft">
              {current.label} · last {range} days
            </h2>
            {derived.estimated ? (
              <span
                className="rounded-full bg-accent-soft px-2 py-0.5 text-[10.5px] text-accent"
                title="Built by PostOS from the change in each post’s counts"
              >
                Estimated by PostOS
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[34px] leading-none font-semibold tracking-[-0.02em] text-fg">
              {formatMetric(derived.value, derived.kind)}
            </span>
            <DeltaChip delta={derived.delta} range={range} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div role="radiogroup" aria-label="Chart metric" className="flex flex-wrap gap-1.5">
            {chart.metrics.map((m) => {
              const on = m.metric === current.metric
              return (
                <button
                  key={m.metric}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setSelected(m.metric)}
                  className={cn(
                    "h-8 rounded-full border px-3 text-[12.5px] transition-colors",
                    on ? "border-transparent bg-fg text-bg" : "border-edge text-fg-soft hover:bg-hover hover:text-fg",
                  )}
                >
                  {m.label}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={() => setAsTable((v) => !v)}
            aria-pressed={asTable}
            aria-label={asTable ? "Show as chart" : "Show as table"}
            title={asTable ? "Show as chart" : "Show as table"}
            className="ml-1 flex size-8 items-center justify-center rounded-full border border-edge text-muted transition-colors hover:bg-hover hover:text-fg"
          >
            {asTable ? <ChartAreaIcon className="size-4" /> : <TableIcon className="size-4" />}
          </button>
        </div>
      </div>

      {asTable ? (
        <div className="scroll-slim max-h-[240px] overflow-y-auto rounded-xl border border-edge">
          <table className="w-full text-[13px]">
            <thead className="sticky top-0 bg-card">
              <tr className="border-b border-edge text-left text-[11.5px] text-muted">
                <th className="px-3 py-2 font-normal">Day</th>
                <th className="px-3 py-2 text-right font-normal">{current.label}</th>
              </tr>
            </thead>
            <tbody>
              {chart.labels.map((day, i) => (
                <tr key={day} className="border-b border-edge last:border-0">
                  <td className="px-3 py-1.5 text-fg-soft">{shortDay(day)}</td>
                  <td className="px-3 py-1.5 text-right text-fg tabular-nums">
                    {derived.series[i] === null ? "Not reported yet" : formatMetric(derived.series[i], derived.kind)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <TrendChart labels={chart.labels} series={derived.series} metricLabel={current.label} kind={derived.kind} />
      )}
    </section>
  )
}
