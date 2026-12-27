"use client"

import { useEffect, useState } from "react"

/** The session cookie of Supabase, which can be split in numbered parts. */
const SESSION_COOKIE = /(?:^|; )sb-[^=]+-auth-token(?:\.\d+)?=/

export const hasSession = () => SESSION_COOKIE.test(document.cookie)

/**
 * Email of the signed-in user, null without a session, or undefined until it is known. Asks the server only when there is a session cookie,
 * so people without an account never trigger a request.
 */
export function useAccount(): string | null | undefined {
  const [email, setEmail] = useState<string | null>()

  useEffect(() => {
    if (!hasSession()) return setEmail(null)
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
