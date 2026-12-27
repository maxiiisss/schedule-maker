import "server-only"

import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

import { isSessionOnly, sessionCookie } from "@/lib/account/session"
import { ACCOUNTS_ENABLED, SECURE_COOKIES, SUPABASE_KEY, SUPABASE_URL } from "./config"

/** Supabase for one request. Never share it between requests: it carries the visitor's session. */
export async function createClient() {
  const cookieStore = await cookies()
  const sessionOnly = isSessionOnly(cookieStore.getAll())
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: { secure: SECURE_COOKIES },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, sessionCookie(options, sessionOnly))
          }
        } catch {
          // Server Components cannot write cookies: proxy.ts already refreshed the session.
        }
      },
    },
  })
}

/** Email of the signed-in visitor, from a verified token, or null. */
export async function getAccountEmail(): Promise<string | null> {
  if (!ACCOUNTS_ENABLED) return null
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  return data?.claims.email ?? null
}
