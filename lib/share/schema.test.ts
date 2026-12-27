import { describe, expect, it } from "vitest"

import { resolveColor } from "@/lib/schedule/colors"
import { COURSE_COLORS } from "@/lib/schedule/constants"
import { MAX_COURSES, parseSharedSchedule } from "./schema"

const course = { title: "Cálculo", room: "", start: "08:30", end: "10:00", days: ["MON"], colorId: "sky" }
const parse = (change: object = {}, name = "Ana") => parseSharedSchedule({ name, courses: [{ ...course, ...change }] })
const first = (change: object) => {
  const result = parse(change)
  return result.ok ? result.data.courses[0] : null
}

describe("parseSharedSchedule", () => {
  it("keeps only the known fields", () => {
    expect(first({ id: "x", extra: 1 })).toEqual({ ...course, id: "c0" })
  })

  it("does not take names that every object has for colors", () => {
    for (const colorId of ["constructor", "__proto__", "toString"]) {
      expect(first({ colorId })?.colorId).toBe("blue")
      expect(resolveColor(colorId)).toBe(COURSE_COLORS[0])
    }
  })

  it("removes characters that the database refuses or that turn the text around", () => {
    expect(first({ title: "a\u0000b\ud800c\u202Ed" })?.title).toBe("abcd")
    const named = parse({}, "\u202EAna\u0007")
    expect(named.ok && named.data.name).toBe("Ana")
  })

  it("keeps accents and joined emojis", () => {
    expect(first({ title: "Ñandú 👩‍👩‍👧" })?.title).toBe("Ñandú 👩‍👩‍👧")
  })

  it("refuses invisible titles, wrong days, wrong times and too many courses", () => {
    for (const change of [{ title: "\u200b\u2060" }, { days: ["__proto__"] }, { days: { length: 1 } }, { end: "25:00" }]) {
      expect(parse(change).ok).toBe(false)
    }
    expect(parseSharedSchedule({ courses: Array(MAX_COURSES + 1).fill(course) }).ok).toBe(false)
  })
})
