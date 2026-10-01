import { describe, expect, it } from "vitest"

import { COMPARISON, PLAN_ORDER, PLAN_TIERS } from "./plans"

describe("plan catalog", () => {
  it("states every comparison row for every plan", () => {
    for (const group of COMPARISON) {
      for (const row of group.rows) {
        for (const plan of PLAN_ORDER) expect(row.values[plan], `${row.label} / ${plan}`).not.toBeUndefined()
        expect(row.description.length).toBeGreaterThan(0)
      }
    }
  })

  it("never gives Free something a paid plan lacks", () => {
    for (const row of COMPARISON.flatMap((group) => group.rows)) {
      if (row.values.FREE === true) {
        expect(row.values.CREATOR, row.label).not.toBe(false)
        expect(row.values.AGENCY, row.label).not.toBe(false)
      }
    }
  })

  it("has copy for every plan", () => {
    for (const plan of PLAN_ORDER) expect(PLAN_TIERS[plan].highlights.length).toBeGreaterThan(0)
  })
})
