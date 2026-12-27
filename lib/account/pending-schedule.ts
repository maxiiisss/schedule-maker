import { PENDING_SCHEDULE_STORAGE_KEY } from "@/lib/schedule/storage-keys"
import { readableCourses } from "@/lib/schedule/stored"
import type { Course } from "@/lib/schedule/types"

/** A schedule someone shared, waiting to be saved in the account. */
export interface PendingSchedule {
  name: string
  courses: Course[]
}

/** Kept only in this tab, so it also survives signing in or creating the account first. */
export function leavePending(schedule: PendingSchedule) {
  window.sessionStorage.setItem(PENDING_SCHEDULE_STORAGE_KEY, JSON.stringify(schedule))
}

export function readPending(): PendingSchedule | null {
  try {
    const raw = JSON.parse(window.sessionStorage.getItem(PENDING_SCHEDULE_STORAGE_KEY) ?? "null")
    return typeof raw?.name === "string" ? { name: raw.name, courses: readableCourses(raw.courses) } : null
  } catch {
    return null
  }
}

export function takePending(): PendingSchedule | null {
  const pending = readPending()
  if (pending) window.sessionStorage.removeItem(PENDING_SCHEDULE_STORAGE_KEY)
  return pending
}
