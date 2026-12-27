import type { SupabaseClient } from "@supabase/supabase-js"

import { readableCourses } from "@/lib/schedule/stored"
import type { SavedSchedule } from "./schedule-changes"
import { ScheduleLimitError, type ScheduleApi } from "./schedule-sync"

const COLUMNS = "id, name, courses, revision, created_at"

interface Row {
  id: string
  name: string
  courses: unknown
  revision: number
  created_at: string
}

function toSchedule({ id, name, courses, revision, created_at }: Row): SavedSchedule {
  return { id, name, courses: readableCourses(courses), revision, createdAt: created_at }
}

/** The database only returns and changes the rows of whoever is signed in. */
export function scheduleApi(supabase: SupabaseClient): ScheduleApi {
  const table = () => supabase.from("schedules")
  return {
    async list() {
      const { data } = await table().select(COLUMNS).order("updated_at", { ascending: false }).throwOnError()
      return data.map(toSchedule)
    },
    async get(id) {
      const { data } = await table().select(COLUMNS).eq("id", id).maybeSingle().throwOnError()
      return data && toSchedule(data)
    },
    async create(name, courses) {
      const { data, error } = await table().insert({ name, courses }).select(COLUMNS).single()
      if (error) throw error.hint === "schedule_limit" ? new ScheduleLimitError() : error
      return toSchedule(data)
    },
    async save(id, courses, revision) {
      const { data } = await table()
        .update({ courses })
        .eq("id", id)
        .eq("revision", revision)
        .select("revision")
        .maybeSingle()
        .throwOnError()
      return data ? data.revision : null
    },
    async rename(id, name) {
      await table().update({ name }).eq("id", id).throwOnError()
    },
    async remove(id) {
      await table().delete().eq("id", id).throwOnError()
    },
  }
}
