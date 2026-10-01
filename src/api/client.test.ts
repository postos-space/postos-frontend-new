import { describe, expect, it } from "vitest"

import { ApiError, canRetry, errorMessage } from "./client"

describe("errorMessage", () => {
  it("prefers the first field detail from the API", () => {
    const error = new ApiError(400, "VALIDATION_FAILED", "Validation failed", [
      { field: "email", message: "email must be an email" },
    ])
    expect(errorMessage(error)).toBe("email must be an email")
  })

  it("uses the API message when there are no details", () => {
    expect(errorMessage(new ApiError(409, "EMAIL_TAKEN", "Email already registered"))).toBe("Email already registered")
  })

  it("uses a plain Error's message, and the fallback for anything else", () => {
    expect(errorMessage(new Error("boom"))).toBe("boom")
    expect(errorMessage("nope")).toBe("Something went wrong")
    expect(errorMessage(undefined, "Try again")).toBe("Try again")
  })
})

// Regression: ISSUE-003 — retry was offered for client errors that can only fail again
// Found by /qa on 2026-10-01
describe("canRetry", () => {
  it.each([
    [404, false],
    [400, false],
    [403, false],
    [408, true],
    [429, true],
    [500, true],
    [503, true],
  ])("status %i → %s", (status, expected) => {
    expect(canRetry(new ApiError(status, "X", "x"))).toBe(expected)
  })

  it("retries network failures and unknown errors", () => {
    expect(canRetry(new ApiError(0, "NETWORK_ERROR", "offline"))).toBe(true)
    expect(canRetry(new Error("boom"))).toBe(true)
  })
})
