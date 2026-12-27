import { describe, expect, it } from "vitest"

import { isSessionOnly, SESSION_COOKIE, sessionCookie } from "./session"

describe("sessionCookie", () => {
  const long = { path: "/", maxAge: 34560000 }

  it("keeps the end date when the person stays signed in", () => {
    expect(sessionCookie(long, false)).toEqual(long)
  })

  it("leaves it without one when they do not", () => {
    expect(sessionCookie(long, true)).toEqual({ path: "/" })
  })

  it("still deletes cookies", () => {
    expect(sessionCookie({ path: "/", maxAge: 0 }, true).maxAge).toBe(0)
  })
})

it("recognizes the cookies", () => {
  expect(SESSION_COOKIE.test("a=1; sb-abc-auth-token.0=x")).toBe(true)
  expect(SESSION_COOKIE.test("sb-abc-auth-token-code-verifier=x")).toBe(false)
  expect(isSessionOnly([{ name: "a" }, { name: "session-only" }])).toBe(true)
})
