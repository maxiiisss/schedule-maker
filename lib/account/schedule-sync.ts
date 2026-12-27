import type { Course } from "@/lib/schedule/types"
import { decideStart, mainSchedule, mergeChanges, sameCourses, type AccountLink, type SavedSchedule } from "./schedule-changes"

export const DEFAULT_NAME = "Mi horario"
export const MAX_NAME = 40
export const MAX_SCHEDULES = 12

/** Thrown by `create` when the account is full. */
export class ScheduleLimitError extends Error {}

/** The account's side. Every method throws when the account cannot be reached. */
export interface ScheduleApi {
  /** Latest used first. */
  list(): Promise<SavedSchedule[]>
  get(id: string): Promise<SavedSchedule | null>
  create(name: string, courses: Course[]): Promise<SavedSchedule>
  /** The new revision, or null when `revision` is no longer the latest one. */
  save(id: string, courses: Course[], revision: number): Promise<number | null>
  rename(id: string, name: string): Promise<void>
  remove(id: string): Promise<void>
}

/** This browser's side. */
export interface Device {
  read(): Course[]
  write(courses: Course[]): void
  readLink(): AccountLink | null
  writeLink(link: AccountLink): void
  /** The schedule that was only in this browser is now `id` in the account. */
  uploaded?(id: string): void
}

export type SyncStatus = "loading" | "saving" | "saved" | "offline" | "choose"
export type SyncResult = "ok" | "limit" | "offline"

export interface SyncState {
  status: SyncStatus
  schedules: SavedSchedule[]
  activeId: string | null
}

/**
 * Keeps the schedule of this browser and the account's copy equal.
 *
 * The browser's copy is always the one on screen, so the app works the same without connection.
 * The link is read from storage every time: another tab may have opened a different schedule.
 */
export class ScheduleSync {
  state: SyncState = { status: "loading", schedules: [], activeId: null }
  private queue: Promise<unknown> = Promise.resolve()

  constructor(
    private readonly userId: string,
    private readonly api: ScheduleApi,
    private readonly device: Device,
    private readonly onChange: (state: SyncState) => void = () => {},
  ) {
    const link = this.link()
    if (!link) return
    const { id, name, revision, base } = link
    this.state = { status: "loading", schedules: [{ id, name, revision, courses: base, createdAt: "" }], activeId: id }
  }

  /** Whether this browser has changes the account does not. */
  hasUnsaved(): boolean {
    const link = this.link()
    return link !== null && !sameCourses(this.device.read(), link.base)
  }

  /** Brings what changed in the account and saves what changed here. */
  refresh(): Promise<SyncResult> {
    return this.run(async () => {
      const saved = await this.api.list()
      this.set({ schedules: saved })
      const here = this.device.read()
      const start = decideStart(this.userId, this.device.readLink(), here, saved)
      if (start.kind === "ask") return this.set({ status: "choose", activeId: null })
      if (start.kind === "open") this.open(start.schedule)
      if (start.kind === "continue") this.rebase(start.link, start.schedule)
      if (start.kind === "create") {
        const created = await this.api.create(DEFAULT_NAME, start.courses)
        if (!sameCourses(start.courses, here)) this.device.write(start.courses)
        this.follow(created)
        this.device.uploaded?.(created.id)
        this.set({ schedules: [created] })
      }
      await this.push()
    })
  }

  save(): Promise<SyncResult> {
    if (!this.hasUnsaved()) return Promise.resolve("ok")
    return this.run(() => this.push())
  }

  select(id: string): Promise<SyncResult> {
    return this.run(async () => {
      await this.push()
      const schedule = await this.api.get(id)
      if (schedule) this.open(schedule)
      this.set({ schedules: await this.api.list() })
    })
  }

  /** Adds an empty schedule and opens it. */
  create(name: string): Promise<SyncResult> {
    return this.run(async () => {
      await this.push()
      const created = await this.api.create(name, [])
      this.set({ schedules: [created, ...this.state.schedules] })
      this.open(created)
    })
  }

  /** Saves a schedule that came from somewhere else, without leaving the one on screen. */
  async add(name: string, courses: Course[]): Promise<{ result: SyncResult; id?: string }> {
    let id: string | undefined
    const result = await this.run(async () => {
      const added = await this.api.create(name, courses)
      id = added.id
      this.set({ schedules: [...this.state.schedules, added] })
    })
    return { result, id }
  }

  rename(id: string, name: string): Promise<SyncResult> {
    return this.run(async () => {
      await this.api.rename(id, name)
      const link = this.link()
      if (link?.id === id) this.device.writeLink({ ...link, name })
      this.set({ schedules: this.state.schedules.map((item) => (item.id === id ? { ...item, name } : item)) })
    })
  }

  /** The last schedule cannot be removed: there is always one to show. */
  remove(id: string): Promise<SyncResult> {
    return this.run(async () => {
      const saved = await this.api.list()
      const next = mainSchedule(saved.filter((schedule) => schedule.id !== id))
      if (!next) return
      await this.api.remove(id)
      if (this.link()?.id === id) this.open(next)
      this.set({ schedules: saved.filter((schedule) => schedule.id !== id) })
    })
  }

  /** Answer to the "choose" status. The schedules of the account are never lost. */
  choose(use: "account" | "device", accountId: string, keepDeviceAs: string | null): Promise<SyncResult> {
    return this.run(async () => {
      const here = this.device.read()
      const kept = keepDeviceAs ? await this.api.create(keepDeviceAs, here) : null
      if (kept) this.device.uploaded?.(kept.id)
      if (use === "device" && kept) this.follow(kept)
      else {
        const schedule = await this.api.get(accountId)
        if (schedule) this.open(schedule)
      }
      this.set({ schedules: await this.api.list() })
      await this.push()
    })
  }

  private link(): AccountLink | null {
    const link = this.device.readLink()
    return link?.userId === this.userId ? link : null
  }

  private set(change: Partial<SyncState>) {
    this.state = { ...this.state, ...change }
    this.onChange(this.state)
  }

  /** One operation at a time, in order. */
  private run(work: () => Promise<void>): Promise<SyncResult> {
    const result = this.queue.then(async (): Promise<SyncResult> => {
      if (this.state.status === "saved" || this.state.status === "offline") this.set({ status: "saving" })
      try {
        await work()
        const link = this.link()
        if (link) this.set({ status: this.hasUnsaved() ? "saving" : "saved", activeId: link.id })
        return "ok"
      } catch (error) {
        const limit = error instanceof ScheduleLimitError
        if (this.state.status !== "choose") {
          this.set({ status: limit && !this.hasUnsaved() ? "saved" : "offline", activeId: this.link()?.id ?? null })
        }
        return limit ? "limit" : "offline"
      }
    })
    this.queue = result
    return result
  }

  private async push() {
    // Several rounds: the person can keep editing meanwhile, or another device can save first.
    for (let round = 0; round < 5; round++) {
      const link = this.link()
      const courses = this.device.read()
      if (!link || sameCourses(courses, link.base)) return
      const revision = await this.api.save(link.id, courses, link.revision)
      const current = this.link()
      if (current?.id !== link.id) return
      if (revision !== null) {
        this.device.writeLink({ ...link, revision, base: courses })
        this.set({
          schedules: this.state.schedules.map((item) => (item.id === link.id ? { ...item, courses, revision } : item)),
        })
        continue
      }
      const latest = await this.api.get(link.id)
      // Deleted from another device: the next refresh decides what to do with these courses.
      if (!latest) throw new Error("schedule deleted")
      this.rebase(link, latest)
    }
  }

  private follow(schedule: SavedSchedule) {
    this.device.writeLink({
      userId: this.userId,
      id: schedule.id,
      name: schedule.name,
      revision: schedule.revision,
      base: schedule.courses,
    })
  }

  private open(schedule: SavedSchedule) {
    this.device.write(schedule.courses)
    this.follow(schedule)
  }

  private rebase(link: AccountLink, latest: SavedSchedule) {
    const here = this.device.read()
    const merged = mergeChanges(link.base, here, latest.courses)
    if (!sameCourses(merged, here)) this.device.write(merged)
    this.follow(latest)
  }
}
