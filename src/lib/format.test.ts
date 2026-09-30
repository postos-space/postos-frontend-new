import { describe, expect, it } from "vitest"

import { headline, initials, pluralize } from "./format"

describe("pluralize", () => {
  it.each([
    [0, "0 images"],
    [1, "1 image"],
    [2, "2 images"],
  ])("%i → %s", (count, expected) => {
    expect(pluralize(count, "image")).toBe(expected)
  })

  it("uses an explicit plural", () => {
    expect(pluralize(2, "reply", "replies")).toBe("2 replies")
  })
})

describe("headline", () => {
  it("drops a script beat label and trims to the limit", () => {
    expect(headline("HOOK (0–2s): Coffee that tastes like a place\nmore")).toBe("Coffee that tastes like a place")
    expect(headline("a".repeat(100), 10)).toBe(`${"a".repeat(9)}…`)
  })
})

describe("initials", () => {
  it("takes up to two words", () => {
    expect(initials("QA Tester Extra")).toBe("QT")
    expect(initials("  ")).toBe("")
  })
})
