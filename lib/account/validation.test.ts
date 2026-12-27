import { describe, expect, it } from "vitest"

import { authErrorMessage, codeError, emailError, newPasswordError } from "./validation"

describe("emailError", () => {
  it("accepts an email, also with spaces around it", () => {
    expect(emailError(" ana.perez@uc.cl ")).toBeUndefined()
  })
  it("rejects empty and incomplete emails", () => {
    for (const email of ["", "  ", "ana", "ana@uc", "ana @uc.cl"]) expect(emailError(email)).toBeTruthy()
  })
})

describe("newPasswordError", () => {
  it("needs at least 8 characters", () => {
    expect(newPasswordError("1234567")).toBeTruthy()
    expect(newPasswordError("12345678")).toBeUndefined()
  })
  it("counts bytes for the upper limit, as bcrypt does", () => {
    expect(newPasswordError("a".repeat(72))).toBeUndefined()
    expect(newPasswordError("ñ".repeat(37))).toBeTruthy()
  })
})

describe("codeError", () => {
  it("only accepts the exact number of digits", () => {
    expect(codeError("01234567")).toBeUndefined()
    for (const code of ["", "1234567", "123456789", "1234567a"]) expect(codeError(code)).toBeTruthy()
  })
})

describe("authErrorMessage", () => {
  it("does not tell whether the email exists", () => {
    expect(authErrorMessage("invalid_credentials")).toBe("El correo o la contraseña no coinciden.")
  })
  it("has a fallback for unknown and missing codes", () => {
    expect(authErrorMessage(undefined)).toBe(authErrorMessage("something_new"))
  })
})
