"use client"

import { useEffect, useState } from "react"

import { forgetEndedSession } from "@/lib/account/link-storage"
import { START_SEEN_STORAGE_KEY } from "@/lib/schedule/storage-keys"
import { Notice } from "./form-parts"

const TEXT = {
  clean: "Tu sesión terminó y tus horarios se quitaron de este dispositivo. Entra para verlos de nuevo.",
  unsaved: "Tu sesión terminó. Entra para guardar los últimos cambios que quedaron en este dispositivo.",
}

/** Says why someone who did not keep their session is here again. */
export function SessionNotice() {
  const [ended, setEnded] = useState<keyof typeof TEXT | null>(null)
  useEffect(() => {
    try {
      // This page was seen, so "/" does not send here again.
      window.localStorage.setItem(START_SEEN_STORAGE_KEY, "1")
      // Kept in state: in development effects run twice and the second time nothing is left.
      setEnded((current) => forgetEndedSession() ?? current)
    } catch {
      // storage unavailable: there is nothing to remember or to remove
    }
  }, [])
  return ended ? <Notice>{TEXT[ended]}</Notice> : null
}
