import { describe, expect, it } from "vitest"

import { ApiError, errorMessage } from "./client"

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
