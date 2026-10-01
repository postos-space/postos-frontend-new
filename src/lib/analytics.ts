import type { MetricKind } from "@/api/types"

/** A metric value for display: counts get separators (compact past 100k), rates two decimals. */
export function formatMetric(value: number | null | undefined, kind: MetricKind): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—"
  if (kind === "percent") return `${value.toFixed(2)}%`
  if (Math.abs(value) >= 100_000) {
    return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value)
  }
  return new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(Math.round(value))
}

/** Clean axis ticks, e.g. 0 / 1,000 / 2,000; never a half-person. */
export function axisTicks(max: number, count = 4): number[] {
  if (!(max > 0)) return [0, 1]
  const rough = max / count
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = Math.max([1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rough) ?? 10 * magnitude, 1)
  const top = Math.ceil(max / step) * step
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
}

export type DeltaTone = "up" | "down" | "flat"

/** Direction of a % change. Every metric on the page is better when it goes up. */
export function deltaTone(delta: number): DeltaTone {
  if (Math.abs(delta) < 0.05) return "flat"
  return delta > 0 ? "up" : "down"
}

/** "+12.3%", "−4%", "0%" */
export function formatDelta(delta: number): string {
  const tone = deltaTone(delta)
  if (tone === "flat") return "0%"
  const abs = Math.abs(delta)
  const digits = abs >= 100 ? 0 : 1
  return `${tone === "up" ? "+" : "−"}${abs.toFixed(digits).replace(/\.0$/, "")}%`
}

/** "Sep 3" for a YYYY-MM-DD day (read as UTC, as the API dates them). */
export function shortDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" })
}

/**
 * Splits a series with gaps into runs of consecutive reported points, so a line
 * stops at a missing day instead of diving to zero.
 */
export function segments(series: (number | null)[]): { start: number; values: number[] }[] {
  const runs: { start: number; values: number[] }[] = []
  let current: { start: number; values: number[] } | null = null
  series.forEach((value, i) => {
    if (value === null) {
      current = null
      return
    }
    if (!current) {
      current = { start: i, values: [] }
      runs.push(current)
    }
    current.values.push(value)
  })
  return runs
}

/** Index of the last reported point, or -1. */
export function lastReported(series: (number | null)[]): number {
  for (let i = series.length - 1; i >= 0; i--) if (series[i] !== null) return i
  return -1
}
