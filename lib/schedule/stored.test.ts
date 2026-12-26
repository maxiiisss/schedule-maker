import { describe, expect, it, vi } from "vitest"

import { readHistory } from "./history"
import { readPeople } from "./people"
import { readableCourses } from "./stored"

const course = {
  id: "a",
  title: "Cálculo",
  room: "B-204",
  start: "08:30",
  end: "10:00",
  days: ["MON", "WED"],
  colorId: "blue",
}

describe("readableCourses", () => {
  it("keeps valid courses untouched", () => {
    expect(readableCourses([course])).toEqual([course])
  })

  it("returns nothing when the value is not a list", () => {
    for (const value of [null, undefined, {}, "x", 3]) expect(readableCourses(value)).toEqual([])
  })

  it("drops broken entries and keeps the rest", () => {
    expect(readableCourses([null, 1, {}, { id: "b", title: "x" }, course])).toEqual([course])
  })

  it("drops unknown days, and the course when none is left", () => {
    expect(readableCourses([{ ...course, days: ["MON", "FOO", "toString", 3] }])[0].days).toEqual(["MON"])
    expect(readableCourses([{ ...course, days: ["FOO"] }])).toEqual([])
  })

  it("fills in a missing room or color instead of losing the course", () => {
    const { room: _room, colorId: _colorId, ...partial } = course
    expect(readableCourses([partial])).toEqual([{ ...course, room: "", colorId: "" }])
  })

  it("keeps a course with an odd time so it can be fixed", () => {
    expect(readableCourses([{ ...course, start: "abc" }])).toHaveLength(1)
  })
})

describe("stored people and history", () => {
  it("survive broken courses inside an entry", () => {
    const person = { id: "p", name: "Ana", colorId: "orange", visible: true, courses: [{}, course] }
    const entry = { sourceId: "s", name: "Ana", savedAt: 1, courses: [null, course] }
    vi.stubGlobal("window", {
      localStorage: { getItem: (key: string) => JSON.stringify(key.includes("people") ? [person] : [entry]) },
    })

    expect(readPeople()).toEqual([{ ...person, courses: [course] }])
    expect(readHistory()).toEqual([{ ...entry, courses: [course] }])
    vi.unstubAllGlobals()
  })
})
