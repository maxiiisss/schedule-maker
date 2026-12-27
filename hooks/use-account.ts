"use client"

import { useEffect, useState } from "react"

/** The session cookie of Supabase, which can be split in numbered parts. */
const SESSION_COOKIE = /(?:^|; )sb-[^=]+-auth-token(?:\.\d+)?=/

/**
 * Email of the signed-in user, or null. Asks the server only when there is a session cookie,
 * so people without an account never trigger a request.
 */
export function useAccount(): string | null {
  const [email, setEmail] = useState<string | null>(null)

  useEffect(() => {
    if (!SESSION_COOKIE.test(document.cookie)) return
    let active = true
    fetch("/api/account")
      .then((response) => response.json())
      .then((data: { email: string | null }) => {
        if (active) setEmail(data.email)
      })
      .catch(() => {
        // offline: the schedule works the same and the page simply offers to sign in
      })
    return () => {
      active = false
    }
  }, [])

  return email
}
