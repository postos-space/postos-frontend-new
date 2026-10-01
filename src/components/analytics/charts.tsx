"use client"

import * as React from "react"

import type { MetricKind } from "@/api/types"
import { axisTicks, formatMetric, lastReported, segments, shortDay } from "@/lib/analytics"
import { cn } from "@/lib/cn"

/** Width of an element, kept current as it resizes. */
function useWidth<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  const [width, setWidth] = React.useState(0)
  React.useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

type Point = { x: number; y: number }

function linePath(points: Point[]) {
  return points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join("")
}

/** Each gap-free run as a line and an area down to the baseline. */
function runPaths(series: (number | null)[], x: (i: number) => number, y: (v: number) => number, baseline: number) {
  return segments(series).map((run) => {
    const points = run.values.map((v, k) => ({ x: x(run.start + k), y: y(v) }))
    const line = linePath(points)
    const area = `${line}L${points[points.length - 1].x.toFixed(1)},${baseline}L${points[0].x.toFixed(1)},${baseline}Z`
    return { key: run.start, line, area, single: points.length === 1 ? points[0] : null }
  })
}

/* -------------------------------- Sparkline -------------------------------- */

/** A small trend line for a KPI tile. Decorative: the tile states the value. */
export function Sparkline({ series, height = 32, className }: { series: (number | null)[]; height?: number; className?: string }) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const reported = series.filter((v): v is number => v !== null)
  const max = Math.max(...reported, 0)
  const pad = 4
  const x = (i: number) => pad + (series.length > 1 ? (i / (series.length - 1)) * (width - 2 * pad) : (width - 2 * pad) / 2)
  const y = (v: number) => height - pad - (max > 0 ? (v / max) * (height - 2 * pad) : 0)
  const last = lastReported(series)

  return (
    <div ref={ref} className={cn("w-full", className)} style={{ height }} aria-hidden="true">
      {width > 0 && reported.length ? (
        <svg width={width} height={height} className="block overflow-visible">
          {runPaths(series, x, y, height - pad).map((run) => (
            <g key={run.key}>
              <path d={run.area} className="fill-chart" fillOpacity={0.1} />
              <path d={run.line} fill="none" className="stroke-chart" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </g>
          ))}
          {last >= 0 ? (
            <circle cx={x(last)} cy={y(series[last] as number)} r={4} className="fill-chart stroke-card" strokeWidth={2} />
          ) : null}
        </svg>
      ) : (
        <div className="h-px w-full bg-edge" style={{ marginTop: height / 2 }} />
      )}
    </div>
  )
}

/* ------------------------------- Trend chart ------------------------------- */

const CHART_HEIGHT = 240
const PAD = { top: 12, right: 12, bottom: 28, left: 48 }

/**
 * Daily area chart for one metric. Hover or arrow keys move a crosshair that
 * reads out the day's value; unreported days are gaps, not zeros.
 */
export function TrendChart({
  labels,
  series,
  metricLabel,
  kind,
}: {
  labels: string[]
  series: (number | null)[]
  metricLabel: string
  kind: MetricKind
}) {
  const [ref, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = React.useState<number | null>(null)
  const reported = series.filter((v): v is number => v !== null)
  const ticks = axisTicks(Math.max(...reported, 0))
  const top = ticks[ticks.length - 1]
  const plotW = Math.max(width - PAD.left - PAD.right, 1)
  const plotH = CHART_HEIGHT - PAD.top - PAD.bottom
  const baseline = PAD.top + plotH
  const x = (i: number) => PAD.left + (series.length > 1 ? (i / (series.length - 1)) * plotW : plotW / 2)
  const y = (v: number) => baseline - (top > 0 ? (v / top) * plotH : 0)
  const last = lastReported(series)
  const xLabelIdx = [...new Set([0, Math.floor((labels.length - 1) / 2), labels.length - 1])]

  const indexAt = (clientX: number, rect: DOMRect) => {
    const rel = (clientX - rect.left - PAD.left) / plotW
    return Math.min(series.length - 1, Math.max(0, Math.round(rel * (series.length - 1))))
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
    event.preventDefault()
    const from = active ?? (last >= 0 ? last : series.length - 1)
    setActive(Math.min(series.length - 1, Math.max(0, from + (event.key === "ArrowRight" ? 1 : -1))))
  }

  const activeValue = active !== null ? series[active] : null
  const tooltipLeft = active !== null ? Math.min(Math.max(x(active), PAD.left + 60), width - 70) : 0

  if (!reported.length) {
    return (
      <div className="flex h-[240px] items-center justify-center rounded-xl border border-dashed border-edge text-[13px] text-muted">
        No {metricLabel.toLowerCase()} reported in this window yet.
      </div>
    )
  }

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height: CHART_HEIGHT }}>
      {width > 0 ? (
        <svg
          width={width}
          height={CHART_HEIGHT}
          role="img"
          aria-label={`${metricLabel} per day, ${shortDay(labels[0])} to ${shortDay(labels[labels.length - 1])}. Use the left and right arrow keys to read each day.`}
          tabIndex={0}
          className="block rounded-lg outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          onPointerMove={(event) => setActive(indexAt(event.clientX, event.currentTarget.getBoundingClientRect()))}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} className="stroke-edge" strokeWidth={1} />
              <text x={PAD.left - 10} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-faint text-[11px] tabular-nums">
                {formatMetric(tick, kind)}
              </text>
            </g>
          ))}
          {xLabelIdx.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={CHART_HEIGHT - 8}
              textAnchor={i === 0 ? "start" : i === labels.length - 1 ? "end" : "middle"}
              className="fill-faint text-[11px]"
            >
              {shortDay(labels[i])}
            </text>
          ))}

          {runPaths(series, x, y, baseline).map((run) => (
            <g key={run.key}>
              <path d={run.area} className="fill-chart" fillOpacity={0.1} />
              <path d={run.line} fill="none" className="stroke-chart" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </g>
          ))}

          {active !== null ? (
            <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={baseline} className="stroke-edge-strong" strokeWidth={1} />
          ) : null}
          {(() => {
            const i = active !== null && activeValue !== null ? active : active === null && last >= 0 ? last : null
            return i !== null ? (
              <circle cx={x(i)} cy={y(series[i] as number)} r={4.5} className="fill-chart stroke-card" strokeWidth={2} />
            ) : null
          })()}
        </svg>
      ) : null}

      {active !== null ? (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-xl border border-edge-strong bg-raised px-3 py-2 shadow-[0_16px_40px_-12px_var(--app-shadow)]"
          style={{ left: tooltipLeft }}
          aria-live="polite"
        >
          <div className="text-[14px] font-medium text-fg">
            {activeValue === null ? "Not reported yet" : formatMetric(activeValue, kind)}
          </div>
          <div className="text-[11.5px] text-muted">
            {metricLabel} · {shortDay(labels[active])}
          </div>
        </div>
      ) : null}
    </div>
  )
}
