import { describe, expect, it } from "vitest"

import type { Course } from "@/lib/schedule/types"
import { decideStart, mergeChanges, sameCourses, type AccountLink, type SavedSchedule } from "./schedule-changes"
import { ScheduleLimitError, ScheduleSync, type Device, type ScheduleApi } from "./schedule-sync"

const course = (id: string, title = id): Course => ({
  id,
  title,
  room: "",
  start: "08:00",
  end: "09:30",
  days: ["MON"],
  colorId: "blue",
})
const ids = (courses: Course[]) => courses.map((item) => item.id)
const [a, b, c] = [course("a"), course("b"), course("c")]

/** An account shared by several devices. */
function fakeAccount(initial: SavedSchedule[] = []) {
  const rows = new Map(initial.map((row) => [row.id, row]))
  const account = { rows, offline: false, limit: 12, beforeSave: () => {} }
  const reach = () => {
    if (account.offline) throw new Error("offline")
  }
  const api: ScheduleApi = {
    list: async () => (reach(), [...rows.values()].reverse()),
    get: async (id) => (reach(), rows.get(id) ?? null),
    create: async (name, courses) => {
      reach()
      if (rows.size >= account.limit) throw new ScheduleLimitError()
      const id = `s${rows.size + 1}`
      const row = { id, name, courses, revision: 1, createdAt: id }
      rows.set(row.id, row)
      return row
    },
    save: async (id, courses, revision) => {
      reach()
      account.beforeSave()
      const row = rows.get(id)
      if (row?.revision !== revision) return null
      rows.set(id, { ...row, courses, revision: revision + 1 })
      return revision + 1
    },
    rename: async (id, name) => (reach(), void rows.set(id, { ...rows.get(id)!, name })),
    remove: async (id) => (reach(), void rows.delete(id)),
  }
  return Object.assign(account, { api })
}

function fakeDevice(courses: Course[] = [], link: AccountLink | null = null) {
  const store = { courses, link }
  const device: Device = {
    read: () => store.courses,
    write: (next) => void (store.courses = next),
    readLink: () => store.link,
    writeLink: (next) => void (store.link = next),
  }
  return Object.assign(store, { device })
}

const saved = (id: string, courses: Course[]): SavedSchedule => ({
  id,
  name: id,
  courses,
  revision: 1,
  createdAt: id,
})

describe("sameCourses", () => {
  it("ignores the order of the keys, which the database changes", () => {
    const reordered = Object.fromEntries(Object.entries(a).reverse()) as unknown as Course
    expect(sameCourses([a], [reordered])).toBe(true)
    expect(sameCourses([a], [{ ...a, room: "B2" }])).toBe(false)
  })
})

describe("mergeChanges", () => {
  it("keeps what each device added", () => {
    expect(ids(mergeChanges([a], [a, b], [a, c]))).toEqual(["a", "c", "b"])
  })
  it("applies a deletion made on either side", () => {
    expect(ids(mergeChanges([a, b], [a, b, c], [a]))).toEqual(["a", "c"])
    expect(ids(mergeChanges([a, b], [a], [a, b, c]))).toEqual(["a", "c"])
  })
  it("keeps the version from here when both changed the same course", () => {
    expect(mergeChanges([a], [course("a", "here")], [course("a", "there")])[0].title).toBe("here")
  })
  it("keeps a course deleted on one side and changed on the other", () => {
    expect(mergeChanges([a, b], [a], [a, course("b", "new")])[1].title).toBe("new")
    expect(mergeChanges([a, b], [a, course("b", "new")], [a])[1].title).toBe("new")
  })
})

describe("decideStart", () => {
  const link = (userId: string, base: Course[]): AccountLink => ({
    userId,
    id: "x",
    name: "x",
    revision: 1,
    base,
  })
  it("does not give one account's schedule to another", () => {
    expect(decideStart("me", link("other", [a]), [a], [])).toEqual({ kind: "create", courses: [] })
    expect(decideStart("me", link("other", [a]), [a], [saved("s1", [b])]).kind).toBe("open")
  })
  it("prefers one that was edited over one saved from another person", () => {
    const own = { ...saved("own", [a]), revision: 4 }
    expect(decideStart("me", null, [], [saved("friend", [b]), own])).toMatchObject({ schedule: { id: "own" } })
    expect(decideStart("me", null, [], [saved("s1", [a]), saved("s2", [b])])).toMatchObject({
      schedule: { id: "s1" },
    })
  })
  it("asks only when this browser has something the account does not", () => {
    expect(decideStart("me", null, [a], [saved("s1", [b])]).kind).toBe("ask")
    expect(decideStart("me", null, [], [saved("s1", [b])]).kind).toBe("open")
    expect(decideStart("me", null, [{ ...a, id: "z" }], [saved("s1", [b]), saved("s2", [a])])).toMatchObject({
      kind: "open",
      schedule: { id: "s2" },
    })
  })
  it("does not lose changes to a schedule deleted elsewhere", () => {
    expect(decideStart("me", link("me", [a]), [a, b], [saved("s1", [c])]).kind).toBe("ask")
    expect(decideStart("me", link("me", [a]), [a], [saved("s1", [c])]).kind).toBe("open")
  })
})

describe("ScheduleSync", () => {
  it("uploads the browser's schedule on the first sign in and leaves it in place", async () => {
    const account = fakeAccount()
    const phone = fakeDevice([a, b])
    const sync = new ScheduleSync("me", account.api, phone.device)
    expect(await sync.refresh()).toBe("ok")
    expect(ids(account.rows.get("s1")!.courses)).toEqual(["a", "b"])
    expect(ids(phone.courses)).toEqual(["a", "b"])
    expect(sync.state).toMatchObject({ status: "saved", activeId: "s1" })
  })

  it("merges when another device saved first", async () => {
    const account = fakeAccount([saved("s1", [a])])
    const phone = fakeDevice()
    const laptop = fakeDevice()
    const [one, two] = [phone, laptop].map((item) => new ScheduleSync("me", account.api, item.device))
    await one.refresh()
    await two.refresh()
    phone.courses = [a, b]
    laptop.courses = [a, c]
    await one.save()
    await two.save()
    await one.refresh()
    expect(ids(account.rows.get("s1")!.courses)).toEqual(["a", "b", "c"])
    expect(ids(phone.courses)).toEqual(ids(laptop.courses))
  })

  it("saves what was edited while a save was on its way", async () => {
    const account = fakeAccount([saved("s1", [a])])
    const phone = fakeDevice()
    const sync = new ScheduleSync("me", account.api, phone.device)
    await sync.refresh()
    phone.courses = [a, b]
    account.beforeSave = () => {
      phone.courses = [a, b, c]
      account.beforeSave = () => {}
    }
    await sync.save()
    expect(ids(account.rows.get("s1")!.courses)).toEqual(["a", "b", "c"])
    expect(sync.state.status).toBe("saved")
  })

  it("keeps offline changes and saves them later", async () => {
    const account = fakeAccount([saved("s1", [a])])
    const phone = fakeDevice()
    const sync = new ScheduleSync("me", account.api, phone.device)
    await sync.refresh()
    account.offline = true
    phone.courses = [a, b]
    expect(await sync.save()).toBe("offline")
    expect(sync.hasUnsaved()).toBe(true)
    account.offline = false
    expect(await sync.refresh()).toBe("ok")
    expect(ids(account.rows.get("s1")!.courses)).toEqual(["a", "b"])
  })

  it("knows the name of the schedule when the account does not answer", async () => {
    const account = fakeAccount([saved("s1", [a])])
    const phone = fakeDevice()
    const first = new ScheduleSync("me", account.api, phone.device)
    await first.refresh()
    await first.rename("s1", "Semestre 1")
    account.offline = true
    const sync = new ScheduleSync("me", account.api, phone.device)
    await sync.refresh()
    expect(sync.state).toMatchObject({ status: "offline", activeId: "s1", schedules: [{ name: "Semestre 1" }] })
    expect(ids(phone.courses)).toEqual(["a"])
  })

  it("does not switch while there are changes it cannot save", async () => {
    const account = fakeAccount([saved("s1", [a]), { ...saved("s2", [b]), revision: 2 }])
    const phone = fakeDevice()
    const sync = new ScheduleSync("me", account.api, phone.device)
    await sync.refresh()
    phone.courses = [b, c]
    account.offline = true
    expect(await sync.select("s1")).toBe("offline")
    expect(ids(phone.courses)).toEqual(["b", "c"])
    account.offline = false
    expect(await sync.select("s1")).toBe("ok")
    expect(ids(phone.courses)).toEqual(["a"])
    expect(ids(account.rows.get("s2")!.courses)).toEqual(["b", "c"])
  })

  it("does not write into the old schedule after another tab opened a different one", async () => {
    const account = fakeAccount([saved("s1", [a]), { ...saved("s2", [b]), revision: 2 }])
    const shared = fakeDevice()
    const [tab, other] = [0, 1].map(() => new ScheduleSync("me", account.api, shared.device))
    await tab.refresh()
    await other.refresh()
    await other.select("s1")
    await tab.save()
    expect(ids(account.rows.get("s2")!.courses)).toEqual(["b"])
  })

  it("asks which one to use, and keeps both when told to", async () => {
    const account = fakeAccount([saved("s1", [a])])
    const phone = fakeDevice([b])
    const sync = new ScheduleSync("me", account.api, phone.device)
    await sync.refresh()
    expect(sync.state.status).toBe("choose")
    expect(account.rows.size).toBe(1)
    await sync.choose("account", "s1", "Otro")
    expect(ids(phone.courses)).toEqual(["a"])
    expect(ids(account.rows.get("s2")!.courses)).toEqual(["b"])
    expect(sync.state).toMatchObject({ status: "saved", activeId: "s1" })
  })

  it("keeps the browser's schedule on screen when that one is chosen", async () => {
    const account = fakeAccount([saved("s1", [a])])
    const phone = fakeDevice([b])
    const sync = new ScheduleSync("me", account.api, phone.device)
    await sync.refresh()
    account.limit = 1
    expect(await sync.choose("device", "s1", "Otro")).toBe("limit")
    expect(sync.state.status).toBe("choose")
    account.limit = 12
    await sync.choose("device", "s1", "Otro")
    expect(ids(phone.courses)).toEqual(["b"])
    expect(sync.state.activeId).toBe("s2")
    expect(ids(account.rows.get("s1")!.courses)).toEqual(["a"])
  })

  it("adds someone's schedule without leaving the one on screen", async () => {
    const account = fakeAccount([saved("s1", [a])])
    const phone = fakeDevice()
    const sync = new ScheduleSync("me", account.api, phone.device)
    await sync.refresh()
    expect(await sync.add("Camila", [b])).toEqual({ result: "ok", id: "s2" })
    expect(ids(phone.courses)).toEqual(["a"])
    expect(sync.state).toMatchObject({ activeId: "s1", schedules: [{ id: "s1" }, { id: "s2" }] })
    account.limit = 2
    expect((await sync.add("Otra", [])).result).toBe("limit")
    expect(sync.state.status).toBe("saved")
  })

  it("opens another schedule when the one on screen is removed, and never removes the last", async () => {
    const account = fakeAccount([saved("s1", [a]), { ...saved("s2", [b]), revision: 2 }])
    const phone = fakeDevice()
    const sync = new ScheduleSync("me", account.api, phone.device)
    await sync.refresh()
    await sync.remove("s2")
    expect(ids(phone.courses)).toEqual(["a"])
    await sync.remove("s1")
    expect(account.rows.size).toBe(1)
  })
})
