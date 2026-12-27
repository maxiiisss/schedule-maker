import { DAY_BY_ID } from "./constants"
import { plainText } from "./text"
import type { Course, DayId } from "./types"

function toCourse(value: unknown): Course | null {
  if (!value || typeof value !== "object") return null
  const raw = value as Record<string, unknown>
  if (
    typeof raw.id !== "string" ||
    typeof raw.title !== "string" ||
    typeof raw.start !== "string" ||
    typeof raw.end !== "string" ||
    !Array.isArray(raw.days)
  ) {
    return null
  }

  const days = [...new Set(raw.days)].filter(
    (day): day is DayId => typeof day === "string" && Object.hasOwn(DAY_BY_ID, day),
  )
  if (days.length === 0) return null

  return {
    id: raw.id,
    title: plainText(raw.title),
    room: typeof raw.room === "string" ? plainText(raw.room) : "",
    start: raw.start,
    end: raw.end,
    days,
    // An unknown color falls back to the first one of the palette when it is drawn.
    colorId: typeof raw.colorId === "string" ? raw.colorId : "",
  }
}

/**
 * Courses read from the browser storage, without the ones the app cannot draw.
 *
 * Storage can hold anything (an old version, an extension, a hand-edited backup), and a single
 * broken entry used to crash the page on every load. Only the shape is checked: a course with
 * an odd time is kept, so the user can still see it and fix it.
 */
export function readableCourses(value: unknown): Course[] {
  if (!Array.isArray(value)) return []
  return value.map(toCourse).filter((course): course is Course => course !== null)
}
