import { describe, expect, it } from "vitest"

import type { PlanPrice } from "@/api/types"
import {
  findPrice,
  formatMoney,
  parseInterval,
  parsePlanSlug,
  perMonth,
  planAction,
  previewPeriod,
  subscribeHref,
  yearlySaving,
} from "./pricing"

const PRICES: PlanPrice[] = [
  { plan: "CREATOR", interval: "MONTHLY", amount: 149900, currency: "INR" },
  { plan: "CREATOR", interval: "YEARLY", amount: 1499000, currency: "INR" },
  { plan: "AGENCY", interval: "MONTHLY", amount: 799900, currency: "INR" },
  { plan: "AGENCY", interval: "YEARLY", amount: 7999000, currency: "INR" },
]

describe("formatMoney", () => {
  it("drops decimals for whole rupees and groups digits the Indian way", () => {
    expect(formatMoney(149900, "INR")).toBe("₹1,499")
    expect(formatMoney(7999000, "INR")).toBe("₹79,990")
    expect(formatMoney(1234567800, "INR")).toBe("₹1,23,45,678")
  })

  it("keeps paise when there are some", () => {
    expect(formatMoney(149950, "INR")).toBe("₹1,499.50")
  })
})

describe("findPrice", () => {
  it("finds the price for a plan and interval", () => {
    expect(findPrice(PRICES, "AGENCY", "YEARLY")?.amount).toBe(7999000)
  })

  it("is undefined when the API has no such price", () => {
    expect(findPrice([], "AGENCY", "YEARLY")).toBeUndefined()
  })
})

describe("perMonth", () => {
  it("shows the monthly price as is", () => {
    expect(perMonth(PRICES[0])).toBe(149900)
  })

  it("spreads a yearly price over 12 months, rounded down to the rupee", () => {
    expect(perMonth(PRICES[1])).toBe(124900) // 14,990 / 12 = 1,249.17
    expect(perMonth(PRICES[3])).toBe(666500) // 79,990 / 12 = 6,665.83
  })
})

describe("planAction", () => {
  it("offers paid plans from Free and marks Free as current", () => {
    expect(planAction("FREE", "FREE")).toEqual({ kind: "current", label: "Your current plan" })
    expect(planAction("FREE", "CREATOR")).toEqual({ kind: "buy", label: "Upgrade to Creator" })
    expect(planAction("FREE", "AGENCY")).toEqual({ kind: "buy", label: "Upgrade to Agency" })
  })

  it("upgrades to a higher plan", () => {
    expect(planAction("CREATOR", "AGENCY")).toEqual({ kind: "buy", label: "Upgrade to Agency" })
  })

  it("extends the current plan", () => {
    expect(planAction("CREATOR", "CREATOR")).toEqual({ kind: "extend", label: "Extend plan" })
  })

  it("does not sell a lower plan or Free to a paid workspace", () => {
    expect(planAction("AGENCY", "CREATOR")).toEqual({ kind: "included", label: "Included in Agency" })
    expect(planAction("CREATOR", "FREE")).toEqual({ kind: "included", label: "Included in Creator" })
  })
})

describe("previewPeriod", () => {
  const now = new Date("2026-10-01T09:00:00.000Z")

  it("starts today from Free", () => {
    const period = previewPeriod({ plan: "FREE", renewsAt: null }, "CREATOR", "MONTHLY", now)
    expect(period).toEqual({ start: now, end: new Date("2026-11-01T09:00:00.000Z"), extending: false })
  })

  it("extends the current plan from its end date", () => {
    const period = previewPeriod({ plan: "CREATOR", renewsAt: "2026-10-20T00:00:00.000Z" }, "CREATOR", "YEARLY", now)
    expect(period).toEqual({
      start: new Date("2026-10-20T00:00:00.000Z"),
      end: new Date("2027-10-20T00:00:00.000Z"),
      extending: true,
    })
  })

  it("starts today when upgrading", () => {
    const period = previewPeriod({ plan: "CREATOR", renewsAt: "2026-10-20T00:00:00.000Z" }, "AGENCY", "MONTHLY", now)
    expect(period.start).toEqual(now)
    expect(period.extending).toBe(false)
  })
})

describe("yearlySaving", () => {
  it("is two months' price", () => {
    expect(yearlySaving(PRICES, "CREATOR")).toBe(299800)
    expect(yearlySaving(PRICES, "AGENCY")).toBe(1599800)
  })

  it("is zero when a price is missing", () => {
    expect(yearlySaving([], "CREATOR")).toBe(0)
  })
})

describe("subscribe URLs", () => {
  it("round-trips plan and billing period", () => {
    expect(subscribeHref("CREATOR", "MONTHLY")).toBe("/upgrade/creator")
    expect(subscribeHref("AGENCY", "YEARLY")).toBe("/upgrade/agency?billing=yearly")
    expect(parsePlanSlug("agency")).toBe("AGENCY")
    expect(parseInterval("yearly")).toBe("YEARLY")
  })

  it("rejects unknown plans and defaults to monthly", () => {
    expect(parsePlanSlug("free")).toBeNull()
    expect(parsePlanSlug("enterprise")).toBeNull()
    expect(parsePlanSlug(undefined)).toBeNull()
    expect(parseInterval(null)).toBe("MONTHLY")
    expect(parseInterval("weekly")).toBe("MONTHLY")
  })
})
