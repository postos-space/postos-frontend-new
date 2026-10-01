import { describe, expect, it } from "vitest"

import { axisTicks, deltaTone, formatDelta, formatMetric, lastReported, segments, shortDay } from "./analytics"

describe("formatMetric", () => {
  it("separates counts, compacts large ones, and fixes rates to two decimals", () => {
    expect(formatMetric(1284, "count")).toBe("1,284")
    expect(formatMetric(12.6, "count")).toBe("13")
    expect(formatMetric(1_250_000, "count")).toBe("1.3M")
    expect(formatMetric(5.857, "percent")).toBe("5.86%")
  })

  it("shows a dash for a value that was never synced", () => {
    expect(formatMetric(null, "count")).toBe("—")
    expect(formatMetric(undefined, "percent")).toBe("—")
  })
})

describe("formatDelta / deltaTone", () => {
  it("signs the change and treats a rounding-level change as flat", () => {
    expect(formatDelta(12.34)).toBe("+12.3%")
    expect(formatDelta(-4)).toBe("−4%")
    expect(formatDelta(150)).toBe("+150%")
    expect(formatDelta(0.01)).toBe("0%")
    expect(deltaTone(0.01)).toBe("flat")
    expect(deltaTone(-2)).toBe("down")
    expect(deltaTone(2)).toBe("up")
  })
})

describe("axisTicks", () => {
  it("rounds to clean steps that cover the maximum", () => {
    expect(axisTicks(1850)).toEqual([0, 500, 1000, 1500, 2000])
    expect(axisTicks(3)).toEqual([0, 1, 2, 3])
    expect(axisTicks(0)).toEqual([0, 1])
  })
})

describe("series helpers", () => {
  it("splits a series into runs at its gaps", () => {
    expect(segments([1, 2, null, 4, null, null])).toEqual([
      { start: 0, values: [1, 2] },
      { start: 3, values: [4] },
    ])
    expect(lastReported([1, null, 3, null])).toBe(2)
    expect(lastReported([null])).toBe(-1)
  })

  it("labels a UTC day without shifting it by the local timezone", () => {
    expect(shortDay("2026-09-03")).toBe("Sep 3")
  })
})
