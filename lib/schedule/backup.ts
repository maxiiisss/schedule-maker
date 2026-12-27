import { readableCourses } from "./stored"
import type { Course } from "./types"
import { validateCourseDraft } from "./validation"

/** Far above any real schedule, and what fits in an account. */
const MAX_BACKUP_COURSES = 200
const MAX_BACKUP_BYTES = 60_000
/** Checked before reading the file. A backup is indented, so it is larger than what it holds. */
export const MAX_BACKUP_FILE_BYTES = 1_000_000

/** The courses of a downloaded backup, or null unless every one of them could be made in the app. */
export function parseBackup(text: string): Course[] | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return null
  }
  if (!Array.isArray(parsed) || parsed.length > MAX_BACKUP_COURSES) return null

  const courses = readableCourses(parsed)
  if (courses.length !== parsed.length || courses.some((course) => validateCourseDraft(course).length > 0)) return null
  if (new TextEncoder().encode(JSON.stringify(courses)).length > MAX_BACKUP_BYTES) return null

  // Two courses with the same id would be edited and deleted together.
  const ids = new Set<string>()
  return courses.map((course, index) => {
    const id = ids.has(course.id) ? `${course.id}-${index}` : course.id
    ids.add(id)
    return { ...course, id }
  })
}
