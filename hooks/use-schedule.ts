"use client"

import { useCallback, useEffect, useMemo, useState } from "react"

import { pickNextColor } from "@/lib/schedule/colors"
import { DAYS, DEFAULT_DAY_IDS } from "@/lib/schedule/constants"
import { SCHEDULE_STORAGE_KEY } from "@/lib/schedule/storage-keys"
import { readableCourses } from "@/lib/schedule/stored"
import type { Course, CourseDraft, Day, ValidationError } from "@/lib/schedule/types"
import { validateCourseDraft, validateCourseDrafts } from "@/lib/schedule/validation"

/** Result of a mutation attempt. */
export interface MutationResult {
  ok: boolean
  errors: ValidationError[]
}

let idCounter = 0
function createId(): string {
  idCounter += 1
  return `course-${Date.now()}-${idCounter}`
}

/**
 * Owns the schedule's in-memory state and exposes intent-based actions.
 *
 * The component tree only talks to this hook; all rules are delegated to
 * the pure domain modules. Swapping the `useState` store for a database or
 * API layer later would not require touching the presentation components.
 */
export function useSchedule(initial: Course[] = []) {
  const [courses, setCourses] = useState<Course[]>(initial)
  // Saved data is read after mount so server and client render the same markup.
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SCHEDULE_STORAGE_KEY)
      const parsed = raw ? (JSON.parse(raw) as unknown) : null
      if (Array.isArray(parsed)) setCourses(readableCourses(parsed))
    } catch {
      // ignore unreadable storage and keep the initial schedule
    }
    setHydrated(true)

    // Another tab changed the schedule. Without this, the next edit here would undo it.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== SCHEDULE_STORAGE_KEY) return
      try {
        setCourses(readableCourses(JSON.parse(event.newValue ?? "[]")))
      } catch {
        // unreadable: keep what is on screen
      }
    }
    window.addEventListener("storage", onStorage)
    return () => window.removeEventListener("storage", onStorage)
  }, [])

  /** Adds one block per draft (one per time slot). Nothing is added unless every draft is valid. */
  const addCourses = useCallback(
    (drafts: CourseDraft[]): MutationResult => {
      const errors = validateCourseDrafts(drafts)
      if (errors.length > 0) return { ok: false, errors }

      const colorId = drafts[0].colorId || pickNextColor(courses)
      const created: Course[] = drafts.map((draft) => ({
        id: createId(),
        title: draft.title.trim(),
        room: draft.room.trim(),
        start: draft.start,
        end: draft.end,
        days: draft.days,
        colorId,
      }))
      setCourses((prev) => [...prev, ...created])
      return { ok: true, errors: [] }
    },
    [courses],
  )

  const updateCourse = useCallback(
    (id: string, draft: CourseDraft): MutationResult => {
      const errors = validateCourseDraft(draft)
      if (errors.length > 0) return { ok: false, errors }

      setCourses((prev) =>
        prev.map((course) =>
          course.id === id
            ? {
                ...course,
                title: draft.title.trim(),
                room: draft.room.trim(),
                start: draft.start,
                end: draft.end,
                days: draft.days,
                colorId: draft.colorId,
              }
            : course,
        ),
      )
      return { ok: true, errors: [] }
    },
    [courses],
  )

  const removeCourse = useCallback((id: string) => {
    setCourses((prev) => prev.filter((course) => course.id !== id))
  }, [])

  const clearAll = useCallback(() => setCourses([]), [])

  const restoreCourses = useCallback((nextCourses: Course[]) => {
    setCourses(nextCourses)
  }, [])

  /** Suggested color for the next new course. */
  const nextColor = useMemo(() => pickNextColor(courses), [courses])

  /**
   * Days that should be visible: the weekday defaults plus any weekend day
   * that currently holds a course. The grid grows/shrinks with the data.
   */
  const visibleDays = useMemo<Day[]>(() => {
    const active = new Set<string>(DEFAULT_DAY_IDS)
    for (const course of courses) {
      for (const day of course.days) active.add(day)
    }
    return DAYS.filter((day) => active.has(day.id))
  }, [courses])

  // Persist schedule to localStorage whenever it changes (after the saved copy was read).
  useEffect(() => {
    if (!hydrated) return
    try {
      const data = JSON.stringify(courses)
      window.localStorage.setItem(SCHEDULE_STORAGE_KEY, data)
    } catch (e) {
      // ignore storage errors (e.g., quota) — keep app usable
    }
  }, [courses, hydrated])

  return {
    courses,
    ready: hydrated,
    visibleDays,
    nextColor,
    addCourses,
    updateCourse,
    removeCourse,
    clearAll,
    restoreCourses,
  }
}
