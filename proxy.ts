import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

import { isSessionOnly, sessionCookie } from "@/lib/account/session"
import { ACCOUNTS_ENABLED, SECURE_COOKIES, SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config"

/** Renews an expiring session before the account pages read it; pages check access themselves. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  if (!ACCOUNTS_ENABLED) return response

  const sessionOnly = isSessionOnly(request.cookies.getAll())
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: { secure: SECURE_COOKIES },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, sessionCookie(options, sessionOnly))
        }
        // Keep any cache from storing a response that carries someone's session.
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value)
      },
    },
  })
  await supabase.auth.getClaims()
  return response
}

// Only the account pages: the schedule itself stays static and never waits for this.
export const config = {
  matcher: ["/login", "/signup", "/account/:path*"],
}
