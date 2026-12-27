import { readableCourses } from "@/lib/schedule/stored"
import type { Course } from "@/lib/schedule/types"

/** A schedule as the account keeps it. */
export interface SavedSchedule {
  id: string
  name: string
  courses: Course[]
  revision: number
  createdAt: string
}

/** Ties the schedule of this browser to one of the account. */
export interface AccountLink {
  userId: string
  id: string
  /** Shown until the account answers, and while there is no connection. */
  name: string
  revision: number
  /** The courses as they were when this browser and the account last agreed. */
  base: Course[]
}

/** Compared field by field: the database does not keep the order of the keys. */
export function sameCourses(a: Course[], b: Course[]): boolean {
  return JSON.stringify(readableCourses(a)) === JSON.stringify(readableCourses(b))
}

const withoutIds = (courses: Course[]) => courses.map((course) => ({ ...course, id: "" }))

/**
 * Joins what changed here and in the account since they last agreed. The same course changed in
 * both places keeps the version from here, which the person is looking at; one deleted in a place
 * and changed in the other is kept.
 */
export function mergeChanges(base: Course[], here: Course[], account: Course[]): Course[] {
  if (sameCourses(here, base)) return account
  if (sameCourses(account, base)) return here

  const before = new Map(base.map((course) => [course.id, course]))
  const mine = new Map(here.map((course) => [course.id, course]))
  const theirs = new Set(account.map((course) => course.id))
  const unchanged = (course: Course) => {
    const old = before.get(course.id)
    return old !== undefined && sameCourses([old], [course])
  }

  const merged: Course[] = []
  for (const course of account) {
    const own = mine.get(course.id)
    if (own) merged.push(unchanged(own) ? course : own)
    else if (!unchanged(course)) merged.push(course)
  }
  for (const course of here) {
    if (!theirs.has(course.id) && !unchanged(course)) merged.push(course)
  }
  return merged
}

/**
 * The one to open where nothing says otherwise: the last one edited. A schedule saved from another
 * person is never edited, so it does not come up in place of one's own. If none was, the first one.
 * `saved` comes with the latest used first.
 */
export function mainSchedule(saved: SavedSchedule[]): SavedSchedule | undefined {
  const [first] = [...saved].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  return saved.find((schedule) => schedule.revision > 1) ?? first
}

export type Start =
  /** The account has nothing yet: these courses become its first schedule. */
  | { kind: "create"; courses: Course[] }
  | { kind: "continue"; schedule: SavedSchedule; link: AccountLink }
  | { kind: "open"; schedule: SavedSchedule }
  /** This browser has a schedule the account does not: the person chooses. */
  | { kind: "ask" }

/** What to do when an account and this browser meet. `saved` comes with the latest used first. */
export function decideStart(
  userId: string,
  link: AccountLink | null,
  here: Course[],
  saved: SavedSchedule[],
): Start {
  const linked = link?.userId === userId ? saved.find((schedule) => schedule.id === link.id) : undefined
  if (link && linked) return { kind: "continue", schedule: linked, link }

  // A copy of another account's schedule, or of a deleted one, is not this browser's own.
  const own = link && sameCourses(here, link.base) ? [] : here
  const main = mainSchedule(saved)
  if (!main) return { kind: "create", courses: own }
  if (own.length === 0) return { kind: "open", schedule: main }
  const equal = saved.find((schedule) => sameCourses(withoutIds(schedule.courses), withoutIds(own)))
  return equal ? { kind: "open", schedule: equal } : { kind: "ask" }
}
