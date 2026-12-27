import { MAX_PEOPLE, nextPersonColor, type Person } from "./compare"
import { rememberPeople } from "./history"
import { readableCourses } from "./stored"
import type { Course } from "./types"

const STORAGE_KEY = "schedule:people:v1"

export type AddPersonResult =
  | { ok: true; people: Person[]; person: Person }
  | { ok: false; reason: "limit" | "duplicate" }

export function readPeople(): Person[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(isPerson)
      .map((person) => ({ ...person, courses: readableCourses(person.courses) }))
  } catch {
    return []
  }
}

export function writePeople(people: Person[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(people))
  } catch {
    // storage unavailable: comparison still works until the page is closed
  }
  // Everyone who was compared stays in the history, even after being removed.
  rememberPeople(people)
}

let counter = 0
function createId(): string {
  counter += 1
  return `p-${Date.now().toString(36)}-${counter}`
}

export type PersonInput = Pick<Person, "name" | "courses" | "sourceId" | "scheduleId">

/** Pure: returns the next list, or why the person could not be added. */
export function withPerson(
  people: Person[],
  input: PersonInput,
): AddPersonResult {
  if (people.length >= MAX_PEOPLE) return { ok: false, reason: "limit" }
  if (input.sourceId && people.some((person) => person.sourceId === input.sourceId)) {
    return { ok: false, reason: "duplicate" }
  }

  if (input.scheduleId && people.some((person) => person.scheduleId === input.scheduleId)) {
    return { ok: false, reason: "duplicate" }
  }

  const person: Person = {
    id: createId(),
    name: input.name.trim() || `Horario ${people.length + 2}`,
    colorId: nextPersonColor(people),
    courses: input.courses,
    sourceId: input.sourceId,
    scheduleId: input.scheduleId,
    visible: true,
  }
  return { ok: true, people: [...people, person], person }
}

/**
 * Pure: brings the schedules of the account being compared up to date, and drops the deleted
 * ones. Returns the same list when nothing changed.
 */
export function followSchedules(
  people: Person[],
  schedules: { id: string; name: string; courses: Course[] }[],
): Person[] {
  let changed = false
  const next = people.flatMap((person) => {
    if (!person.scheduleId) return [person]
    const schedule = schedules.find((item) => item.id === person.scheduleId)
    const same =
      schedule?.name === person.name && JSON.stringify(schedule.courses) === JSON.stringify(person.courses)
    if (same) return [person]
    changed = true
    return schedule ? [{ ...person, name: schedule.name, courses: schedule.courses }] : []
  })
  return changed ? next : people
}

function isPerson(value: unknown): value is Person {
  if (!value || typeof value !== "object") return false
  const person = value as Partial<Person>
  return (
    typeof person.id === "string" &&
    typeof person.name === "string" &&
    typeof person.colorId === "string" &&
    typeof person.visible === "boolean" &&
    Array.isArray(person.courses)
  )
}
