import { describe, expect, it } from "vitest"

import { followSchedules, withPerson } from "./people"
import type { Course } from "./types"

const course = (id: string): Course => ({
  id,
  title: id,
  room: "",
  start: "08:00",
  end: "09:30",
  days: ["MON"],
  colorId: "blue",
})

const compared = () => {
  const first = withPerson([], { name: "Camila", courses: [course("a")], sourceId: "link" })
  if (!first.ok) throw new Error("not added")
  const second = withPerson(first.people, { name: "Semestre 2", courses: [course("b")], scheduleId: "s2" })
  if (!second.ok) throw new Error("not added")
  return second.people
}

describe("schedules of the account in the comparison", () => {
  it("adds each one only once", () => {
    expect(withPerson(compared(), { name: "Otra vez", courses: [], scheduleId: "s2" })).toEqual({
      ok: false,
      reason: "duplicate",
    })
  })

  it("follows changes to its name and courses, and leaves other people alone", () => {
    const people = compared()
    const next = followSchedules(people, [{ id: "s2", name: "Verano", courses: [course("c")] }])
    expect(next[0]).toBe(people[0])
    expect(next[1]).toMatchObject({ id: people[1].id, name: "Verano", courses: [{ id: "c" }] })
  })

  it("drops a deleted one and returns the same list when nothing changed", () => {
    const people = compared()
    expect(followSchedules(people, [])).toEqual([people[0]])
    expect(followSchedules(people, [{ id: "s2", name: "Semestre 2", courses: [course("b")] }])).toBe(people)
  })
})
