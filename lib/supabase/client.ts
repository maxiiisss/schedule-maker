import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr"

import { isSessionOnly, SESSION_ONLY_COOKIE, sessionCookie } from "@/lib/account/session"
import { SESSION_ONLY_STORAGE_KEY } from "@/lib/schedule/storage-keys"
import { SUPABASE_KEY, SUPABASE_URL } from "./config"

/**
 * Supabase in the browser. Signing in happens here and not in the server so that Supabase's
 * rate limits count each visitor, instead of everyone sharing the address of our server.
 */
export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: { secure: window.location.protocol === "https:" },
    cookies: {
      getAll: readCookies,
      setAll(cookiesToSet) {
        const sessionOnly = isSessionOnly(readCookies())
        for (const { name, value, options } of cookiesToSet) {
          document.cookie = serializeCookieHeader(name, value, sessionCookie(options, sessionOnly))
        }
      },
    },
  })
}

const readCookies = () =>
  parseCookieHeader(document.cookie).map(({ name, value }) => ({ name, value: value ?? "" }))

/** Supabase has no code just for this: it is the one for signing in by email, which the app does not use. */
export const sendDeletionCode = (email: string, captchaToken: string | undefined) =>
  createClient().auth.signInWithOtp({ email, options: { shouldCreateUser: false, captchaToken } })

/**
 * Call it right after signing in: coming back cancels the deletion of the account. Returns whether it was
 * waiting to be deleted. If this fails the account is still safe, because signing in is what counts.
 */
export async function restoreAccount(): Promise<boolean> {
  const { data } = await createClient().rpc("restore_account")
  return data === true
}

export const RESTORED_MESSAGE = "Recuperaste tu cuenta. Ya no se eliminará."

/** Whether the next session outlives the browser. Call it before signing in. */
export function keepSession(keep: boolean) {
  document.cookie = serializeCookieHeader(SESSION_ONLY_COOKIE, keep ? "" : "1", {
    path: "/",
    sameSite: "lax",
    secure: window.location.protocol === "https:",
    maxAge: keep ? 0 : undefined,
  })
  try {
    if (keep) window.localStorage.removeItem(SESSION_ONLY_STORAGE_KEY)
    else window.localStorage.setItem(SESSION_ONLY_STORAGE_KEY, "1")
  } catch {
    // storage unavailable: then no schedule stays in this browser either
  }
}
