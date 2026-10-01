import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { combine, nextBestSlot, staggerSlots } from "./schedule"

describe("nextBestSlot", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    // Local 10:00 on a Wednesday.
    vi.setSystemTime(new Date(2026, 8, 30, 10, 0))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it("skips best times that have already passed today", () => {
    expect(nextBestSlot()).toEqual(new Date(2026, 8, 30, 13, 0))
  })

  it("keeps at least five minutes of lead time", () => {
    vi.setSystemTime(new Date(2026, 8, 30, 12, 57))
    expect(nextBestSlot()).toEqual(new Date(2026, 8, 30, 17, 30))
  })

  it("skips slots that are already taken", () => {
    const taken = [new Date(2026, 8, 30, 13, 0).toISOString()]
    expect(nextBestSlot(taken)).toEqual(new Date(2026, 8, 30, 17, 30))
  })

  it("gives each post its own slot, in order", () => {
    const slots = staggerSlots(["a", "b", "c"], [])
    expect(slots.map((slot) => slot.id)).toEqual(["a", "b", "c"])
    expect(new Set(slots.map((slot) => slot.iso)).size).toBe(3)
    expect(slots[0].iso).toBe(new Date(2026, 8, 30, 13, 0).toISOString())
  })
})

describe("combine", () => {
  it("sets the time of day on a date", () => {
    expect(combine(new Date(2026, 9, 5, 22, 10), "09:30")).toEqual(new Date(2026, 9, 5, 9, 30))
  })
})
