"use client"

import { useEffect, useState } from "react"

import { readPending } from "@/lib/account/pending-schedule"
import { Notice } from "./form-parts"

/** Why someone who wanted to save a shared schedule ended up here. */
export function PendingNotice() {
  const [name, setName] = useState<string | null>(null)
  useEffect(() => setName(readPending()?.name ?? null), [])
  return name ? <Notice>Entra o crea una cuenta y «{name}» quedará en tus horarios.</Notice> : null
}
