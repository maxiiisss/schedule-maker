import { readPeople, writePeople } from "@/lib/schedule/people"
import { ACCOUNT_LINK_STORAGE_KEY, SCHEDULE_STORAGE_KEY, SESSION_ONLY_STORAGE_KEY } from "@/lib/schedule/storage-keys"
import { readableCourses } from "@/lib/schedule/stored"
import type { Course } from "@/lib/schedule/types"
import { sameCourses, type AccountLink } from "./schedule-changes"
import type { Device } from "./schedule-sync"
import { hasSession } from "./session"

function readJson(key: string): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "null")
  } catch {
    return null
  }
}

function readLink(): AccountLink | null {
  const link = readJson(ACCOUNT_LINK_STORAGE_KEY) as Partial<AccountLink> | null
  if (
    typeof link?.userId !== "string" ||
    typeof link.id !== "string" ||
    typeof link.name !== "string" ||
    typeof link.revision !== "number"
  ) {
    return null
  }
  return { userId: link.userId, id: link.id, name: link.name, revision: link.revision, base: readableCourses(link.base) }
}

/** The schedule as this browser keeps it. */
export const storedDevice: Device = {
  read: () => readableCourses(readJson(SCHEDULE_STORAGE_KEY)),
  write: (courses: Course[]) => window.localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(courses)),
  readLink,
  writeLink: (link) => window.localStorage.setItem(ACCOUNT_LINK_STORAGE_KEY, JSON.stringify(link)),
}

/** Takes the account's schedule off this browser. One that was never saved in an account stays. */
export function forgetAccountSchedule() {
  if (!readLink()) return
  window.localStorage.removeItem(SCHEDULE_STORAGE_KEY)
  window.localStorage.removeItem(ACCOUNT_LINK_STORAGE_KEY)
  window.localStorage.removeItem(SESSION_ONLY_STORAGE_KEY)
  // The saved schedules that were being compared belong to the account too.
  writePeople(readPeople().filter((person) => !person.scheduleId))
}

/**
 * After a session that was not kept, does the same as signing out. Changes that never reached the
 * account stay, to be saved when the person signs in again. Null if there was no such session.
 */
export function forgetEndedSession(): "clean" | "unsaved" | null {
  if (hasSession() || !window.localStorage.getItem(SESSION_ONLY_STORAGE_KEY)) return null
  const link = readLink()
  if (!link) return null
  if (!sameCourses(storedDevice.read(), link.base)) return "unsaved"
  forgetAccountSchedule()
  return "clean"
}
