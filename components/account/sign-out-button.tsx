"use client"

import { LogOut } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"

export function SignOutButton() {
  const [busy, setBusy] = useState(false)

  const signOut = async () => {
    setBusy(true)
    // Only this device; the schedule kept in the browser is not touched.
    await createClient().auth.signOut({ scope: "local" })
    window.location.assign("/")
  }

  return (
    <Button variant="outline" onClick={signOut} disabled={busy} className="h-11 px-4">
      <LogOut className="size-4" aria-hidden />
      {busy ? "Saliendo…" : "Salir de mi cuenta"}
    </Button>
  )
}
