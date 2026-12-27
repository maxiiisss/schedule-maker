"use client"

import { useEffect, useRef, useState } from "react"

import { storedDevice } from "@/lib/account/link-storage"
import { sameCourses } from "@/lib/account/schedule-changes"
import { ScheduleSync, type Device, type SyncState } from "@/lib/account/schedule-sync"
import { ACCOUNT_LINK_STORAGE_KEY } from "@/lib/schedule/storage-keys"
import type { Course } from "@/lib/schedule/types"
import { moveShareTo } from "@/lib/share/client"

const SAVE_DELAY = 800

export interface AccountSchedules {
  state: SyncState
  sync: ScheduleSync
}

/**
 * Keeps the schedule on screen saved in the account. Null without a session, and then nothing of
 * this is even downloaded.
 */
export function useAccountSchedules(
  signedIn: boolean,
  courses: Course[],
  showCourses: (courses: Course[]) => void,
): AccountSchedules | null {
  const [account, setAccount] = useState<AccountSchedules | null>(null)
  const sync = account?.sync
  // What is on screen, for work that finishes after the render that started it.
  const current = useRef(courses)
  useEffect(() => {
    current.current = courses
  }, [courses])

  useEffect(() => {
    if (!signedIn) return
    let active = true
    let stop = () => {}

    const start = async () => {
      const [{ createClient }, { scheduleApi }] = await Promise.all([
        import("@/lib/supabase/client"),
        import("@/lib/account/schedule-api"),
      ])
      const supabase = createClient()
      const { data } = await supabase.auth.getSession()
      if (!active || !data.session) return

      const device: Device = {
        ...storedDevice,
        uploaded: moveShareTo,
        // Work still pending after leaving the page follows what is stored, not the last screen.
        read: () => (active ? current.current : storedDevice.read()),
        write: (next: Course[]) => {
          storedDevice.write(next)
          if (!active) return
          current.current = next
          showCourses(next)
        },
      }
      const created: ScheduleSync = new ScheduleSync(data.session.user.id, scheduleApi(supabase), device, (state) => {
        if (active) setAccount({ state, sync: created })
      })

      // The name of the schedule is known before the account answers.
      if (created.state.activeId) setAccount({ state: created.state, sync: created })

      // Coming back to the page brings what was changed on another device; leaving saves.
      const onVisibility = () => void (document.visibilityState === "visible" ? created.refresh() : created.save())
      const onOnline = () => void created.refresh()
      const onStorage = (event: StorageEvent) => {
        if (event.key !== ACCOUNT_LINK_STORAGE_KEY) return
        const [before, after] = [event.oldValue, event.newValue].map((value) => value && JSON.parse(value).id)
        // Another tab signed out, or opened a different schedule.
        if (!after) window.location.reload()
        else if (before !== after) void created.refresh()
      }
      document.addEventListener("visibilitychange", onVisibility)
      window.addEventListener("online", onOnline)
      window.addEventListener("storage", onStorage)
      stop = () => {
        void created.save()
        document.removeEventListener("visibilitychange", onVisibility)
        window.removeEventListener("online", onOnline)
        window.removeEventListener("storage", onStorage)
      }
      await created.refresh()
    }

    start().catch(() => {
      // Offline before the code arrived: the schedule keeps working from this browser.
    })
    return () => {
      active = false
      stop()
    }
  }, [signedIn, showCourses])

  useEffect(() => {
    if (!sync?.hasUnsaved()) return
    const timer = window.setTimeout(() => void sync.save(), SAVE_DELAY)
    return () => window.clearTimeout(timer)
  }, [courses, sync])

  return account
}

/** The schedules with the one on screen counted as it is now, not as it was last saved. */
export function withCurrent(state: SyncState, courses: Course[]) {
  return state.schedules.map((schedule) =>
    schedule.id === state.activeId && !sameCourses(schedule.courses, courses) ? { ...schedule, courses } : schedule,
  )
}
