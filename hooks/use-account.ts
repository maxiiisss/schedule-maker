"use client"

import { useEffect, useState } from "react"

import { hasSession } from "@/lib/account/session"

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
