import { describe, expect, it } from "vitest"

import { formatWait, resendWait, serverWait } from "./resend"

describe("resendWait", () => {
  it("grows with each code and then stays", () => {
    expect([0, 1, 2, 3, 9].map(resendWait)).toEqual([60, 120, 300, 300, 300])
  })
})

describe("serverWait", () => {
  const code = "over_email_send_rate_limit"
  it("reads the seconds that Supabase asks for", () => {
    const message = "For security purposes, you can only request this after 42 seconds."
    expect(serverWait({ code, message })).toBe(42)
    expect(serverWait({ code, message: message.replace("42", "0") })).toBe(1)
  })
  it("ignores the hourly limit and other errors", () => {
    expect(serverWait({ code, message: "email rate limit exceeded" })).toBeUndefined()
    expect(serverWait({ code: "unexpected_failure", message: "after 42 seconds" })).toBeUndefined()
  })
})

describe("formatWait", () => {
  it("shows minutes and seconds", () => {
    expect([300, 60, 59, 5].map(formatWait)).toEqual(["5:00", "1:00", "0:59", "0:05"])
  })
})
