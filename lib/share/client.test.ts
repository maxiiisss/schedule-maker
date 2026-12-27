import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { createShare, loadOwnShare, moveShareTo, revokeShare } from "./client"

let created = 0
let deleteStatus = 204

beforeEach(() => {
  created = 0
  deleteStatus = 204
  const store = new Map<string, string>()
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
      removeItem: (key: string) => void store.delete(key),
    },
  })
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    if (init.method === "DELETE") return new Response(null, { status: deleteStatus })
    created += 1
    const id = `share${created}`
    return Response.json({ id, url: `https://host/v/${id}`, editToken: `token${created}` }, { status: 201 })
  })
})
afterEach(() => vi.unstubAllGlobals())

async function create() {
  const result = await createShare("Mi horario", [])
  if (!result.ok) throw new Error("the link was not created")
  return result.share
}

describe("revokeShare", () => {
  it("keeps the new link when the one it replaces is revoked", async () => {
    const previous = await create()
    const current = await create()

    expect(await revokeShare(previous)).toBe(true)
    expect(loadOwnShare()).toEqual(current)
  })

  it("forgets the link when it is the current one", async () => {
    expect(await revokeShare(await create())).toBe(true)
    expect(loadOwnShare()).toBeNull()
  })

  it("keeps the link when the server refuses, so it can be tried again", async () => {
    const share = await create()
    deleteStatus = 500

    expect(await revokeShare(share)).toBe(false)
    expect(loadOwnShare()).toEqual(share)
  })
})

describe("links of an account", () => {
  it("keeps one link per schedule and takes along the one made before", async () => {
    const before = await create()
    moveShareTo("s1")
    expect(loadOwnShare()).toBeNull()
    expect(loadOwnShare("s1")).toEqual(before)

    await createShare("Otro", [], "s2")
    expect(await revokeShare(before, "s1")).toBe(true)
    expect(loadOwnShare("s1")).toBeNull()
    expect(loadOwnShare("s2")?.name).toBe("Otro")
  })
})
