import { describe, expect, it } from "vitest"

import { parseBackup } from "./backup"

const course = { id: "a", title: "Cálculo", room: "B-204", start: "08:30", end: "10:00", days: ["MON"], colorId: "blue" }
const parse = (value: unknown) => parseBackup(JSON.stringify(value))

describe("parseBackup", () => {
  it("reads what the app downloads", () => {
    expect(parse([course])).toEqual([course])
    expect(parse([])).toEqual([])
  })

  it("refuses what is not a schedule", () => {
    for (const text of ["", "{", "null", "{}", '"x"', "[null]", "[1]", "[[]]"]) expect(parseBackup(text)).toBeNull()
  })

  it("refuses times and days that the app would not accept", () => {
    const broken = [{ start: "x" }, { end: "99999:00" }, { start: "20:00" }, { days: [] }, { days: ["XXX"] }, { title: "\u200b" }]
    for (const change of broken) expect(parse([course, { ...course, ...change }])).toBeNull()
  })

  it("refuses a file made to freeze the page or that no account could hold", () => {
    expect(parse(Array.from({ length: 3000 }, () => course))).toBeNull()
    expect(parse([{ ...course, title: "a".repeat(70_000) }])).toBeNull()
  })

  it("gives repeated courses their own id", () => {
    const ids = parse([course, course, course])?.map((item) => item.id)
    expect(new Set(ids).size).toBe(3)
  })
})
