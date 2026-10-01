import { describe, expect, it } from "vitest"

import type { PostStatus } from "@/api/types"
import { canCancel, canPublish, canSchedule, canUnschedule, explainIssue, isDraft, uiStatus } from "./posts"

const ALL: PostStatus[] = [
  "DRAFT",
  "RESEARCHING",
  "GENERATING",
  "AWAITING_APPROVAL",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHING",
  "PUBLISHED",
  "PARTIALLY_PUBLISHED",
  "FAILED",
  "CANCELLED",
]

describe("uiStatus", () => {
  it.each([
    ["DRAFT", "draft"],
    ["RESEARCHING", "draft"],
    ["GENERATING", "draft"],
    ["AWAITING_APPROVAL", "awaiting"],
    ["APPROVED", "awaiting"],
    ["SCHEDULED", "scheduled"],
    ["PUBLISHING", "publishing"],
    ["PUBLISHED", "published"],
    ["PARTIALLY_PUBLISHED", "partial"],
    ["FAILED", "failed"],
    ["CANCELLED", "cancelled"],
  ] as const)("maps %s to %s", (status, expected) => {
    expect(uiStatus(status)).toBe(expected)
  })
})

describe("allowed transitions", () => {
  it("only publishes posts awaiting approval", () => {
    expect(ALL.filter(canPublish)).toEqual(["AWAITING_APPROVAL"])
  })

  it("schedules drafts awaiting approval and reschedules queued posts", () => {
    expect(ALL.filter(canSchedule)).toEqual(["AWAITING_APPROVAL", "SCHEDULED"])
    expect(ALL.filter(canUnschedule)).toEqual(["SCHEDULED"])
  })

  it("never cancels a post that is going out, went out, or is already cancelled", () => {
    for (const status of ["PUBLISHING", "PUBLISHED", "PARTIALLY_PUBLISHED", "CANCELLED"] as const) {
      expect(canCancel(status)).toBe(false)
    }
    expect(canCancel("SCHEDULED")).toBe(true)
    expect(canCancel("FAILED")).toBe(true)
  })

  it("treats failed posts as drafts but not queued or live ones", () => {
    expect(isDraft("FAILED")).toBe(true)
    expect(isDraft("SCHEDULED")).toBe(false)
    expect(isDraft("PUBLISHED")).toBe(false)
  })
})

describe("explainIssue", () => {
  it("rewrites a media-type error in plain words", () => {
    const message = "Instagram accepts image/jpeg (media 3f2a9c1e-0000-4000-8000-000000000000 is image/png)"
    expect(explainIssue({ code: "UNSUPPORTED_MEDIA_TYPE", message }, "Instagram")).toBe(
      "Instagram only accepts JPEG images — this one is a PNG. Upload a JPEG version.",
    )
  })

  it("falls back to the API message with media ids removed", () => {
    const message = "Something odd (media 3f2a9c1e-0000-4000-8000-000000000000) happened"
    expect(explainIssue({ code: "SOMETHING_NEW", message }, "LinkedIn")).toBe("Something odd happened")
  })
})
