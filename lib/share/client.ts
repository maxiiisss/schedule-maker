import type { Course } from "@/lib/schedule/types"

const SHARE_KEY = "schedule:share:v1"

/** Each schedule of an account has its own link; without an account there is only one. */
const shareKey = (scheduleId?: string) => (scheduleId ? `${SHARE_KEY}:${scheduleId}` : SHARE_KEY)

const NAME_KEY = "schedule:share-title"

/** A link the user created from this browser, with the secret to revoke it. */
export interface OwnShare {
  id: string
  url: string
  editToken: string
  /** Optional title of the schedule, as shown on the shared page. */
  name: string
  createdAt: number
}

export type ShareFailure = "rate-limited" | "unavailable" | "too-large" | "failed"

export type CreateShareResult =
  | { ok: true; share: OwnShare }
  | { ok: false; reason: ShareFailure }

export function loadOwnShare(scheduleId?: string): OwnShare | null {
  try {
    const raw = window.localStorage.getItem(shareKey(scheduleId))
    if (!raw) return null
    const share = JSON.parse(raw) as OwnShare
    return { ...share, name: share.name ?? "" }
  } catch {
    return null
  }
}

function saveOwnShare(share: OwnShare | null, scheduleId?: string) {
  try {
    if (share) window.localStorage.setItem(shareKey(scheduleId), JSON.stringify(share))
    else window.localStorage.removeItem(shareKey(scheduleId))
  } catch {
    // storage unavailable: the link still works, it just cannot be revoked later
  }
}

/** The link made before having an account goes with its schedule. */
export function moveShareTo(scheduleId: string) {
  const share = loadOwnShare()
  if (!share) return
  saveOwnShare(share, scheduleId)
  saveOwnShare(null)
}

export function loadShareName(): string {
  try {
    return window.localStorage.getItem(NAME_KEY) ?? ""
  } catch {
    return ""
  }
}

export function saveShareName(name: string) {
  try {
    window.localStorage.setItem(NAME_KEY, name)
  } catch {
    // ignore
  }
}

export async function createShare(
  name: string,
  courses: Course[],
  scheduleId?: string,
): Promise<CreateShareResult> {
  try {
    const response = await fetch("/api/share", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: name.trim(), courses }),
    })

    if (response.status === 429) return { ok: false, reason: "rate-limited" }
    if (response.status === 503) return { ok: false, reason: "unavailable" }
    if (response.status === 413) return { ok: false, reason: "too-large" }
    if (!response.ok) return { ok: false, reason: "failed" }

    const data = (await response.json()) as { id: string; url: string; editToken: string }
    const share: OwnShare = { ...data, name: name.trim(), createdAt: Date.now() }
    saveOwnShare(share, scheduleId)
    return { ok: true, share }
  } catch {
    return { ok: false, reason: "failed" }
  }
}

/**
 * Revoke a link. A 404 means it already expired, which is the same outcome.
 *
 * The saved link is only forgotten when it is the revoked one: replacing a link saves the new
 * one first, and dropping it would leave that link public with no way to revoke it.
 */
export async function revokeShare(share: OwnShare, scheduleId?: string): Promise<boolean> {
  try {
    const response = await fetch(`/api/share/${share.id}`, {
      method: "DELETE",
      headers: { "x-edit-token": share.editToken },
    })
    if (response.ok || response.status === 404) {
      if (loadOwnShare(scheduleId)?.id === share.id) saveOwnShare(null, scheduleId)
      return true
    }
    return false
  } catch {
    return false
  }
}

/**
 * Pull the share id out of whatever the user pasted: a full link
 * (`https://host/v/Ab3dE9fGhJ`, with or without query) or the bare id.
 */
export function parseShareId(input: string): string | null {
  const text = input.trim()
  if (/^[0-9A-Za-z]{10}$/.test(text)) return text

  try {
    const url = new URL(text.includes("://") ? text : `https://${text}`)
    const match = url.pathname.match(/^\/v\/([0-9A-Za-z]{10})\/?$/)
    return match ? match[1] : null
  } catch {
    return null
  }
}

export type FetchSharedResult =
  | { ok: true; name: string; courses: Course[] }
  | { ok: false; reason: "not-found" | "rate-limited" | "failed" }

export async function fetchShared(id: string): Promise<FetchSharedResult> {
  try {
    const response = await fetch(`/api/share/${id}`)
    if (response.status === 404) return { ok: false, reason: "not-found" }
    if (response.status === 429) return { ok: false, reason: "rate-limited" }
    if (!response.ok) return { ok: false, reason: "failed" }

    const data = (await response.json()) as { name: string; courses: Course[] }
    return { ok: true, name: data.name ?? "", courses: data.courses }
  } catch {
    return { ok: false, reason: "failed" }
  }
}
