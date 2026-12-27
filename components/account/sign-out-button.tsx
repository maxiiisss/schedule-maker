"use client"

import { LogOut } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { forgetAccountSchedule, storedDevice } from "@/lib/account/link-storage"
import { scheduleApi } from "@/lib/account/schedule-api"
import { ScheduleSync } from "@/lib/account/schedule-sync"
import { createClient } from "@/lib/supabase/client"
import { FormError } from "./form-parts"

/**
 * Signs out of this device only, and takes the account's schedule off it: it may be a shared
 * computer. Changes that did not reach the account yet are saved first.
 */
export function SignOutButton() {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<"unsaved" | "offline" | null>(null)

  const signOut = async (discard: boolean) => {
    setBusy(true)
    setProblem(null)
    const supabase = createClient()
    const { data } = await supabase.auth.getSession()
    if (data.session && !discard) {
      const sync = new ScheduleSync(data.session.user.id, scheduleApi(supabase), storedDevice)
      if ((await sync.save()) !== "ok") {
        setBusy(false)
        return setProblem("unsaved")
      }
    }
    const { error } = await supabase.auth.signOut({ scope: "local" })
    if (error) {
      setBusy(false)
      return setProblem("offline")
    }
    forgetAccountSchedule()
    window.location.assign("/")
  }

  return (
    <div className="grid justify-items-start gap-3">
      <FormError
        message={
          problem === "unsaved"
            ? "Tus últimos cambios no se han podido guardar en tu cuenta. Revisa tu conexión y vuelve a intentarlo. Si sales ahora, se pierden."
            : problem === "offline"
              ? "No se pudo salir. Revisa tu conexión y vuelve a intentarlo."
              : undefined
        }
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => void signOut(false)} disabled={busy} className="h-11 px-4">
          <LogOut className="size-4" aria-hidden />
          {busy ? "Saliendo…" : problem ? "Reintentar" : "Salir de mi cuenta"}
        </Button>
        {problem === "unsaved" ? (
          <Button variant="destructive" onClick={() => void signOut(true)} disabled={busy} className="h-11 px-4">
            Salir y perder los cambios
          </Button>
        ) : null}
      </div>
      <p className="text-[13px] text-muted-foreground text-pretty">
        Al salir, tu horario se quita de este dispositivo y sigue guardado en tu cuenta.
      </p>
    </div>
  )
}
