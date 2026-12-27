"use client"

import Link from "next/link"
import { useState } from "react"

import { forgetAccountSchedule } from "@/lib/account/link-storage"
import { resendWait, serverWait } from "@/lib/account/resend"
import { authErrorMessage } from "@/lib/account/validation"
import { FLASH_STORAGE_KEY } from "@/lib/schedule/storage-keys"
import { createClient, sendDeletionCode } from "@/lib/supabase/client"
import { PrivacyLink } from "@/components/privacy-link"
import { CodeForm } from "./code-form"
import { ConfirmWordField, focusFirstInvalid, FormError, Heading, linkClass, SubmitButton } from "./form-parts"
import { useCaptcha } from "./use-captcha"

const WORD = "ELIMINAR"

/** Returns a message if it could not be done. The database checks that a code was just typed. */
async function deleteAccount(): Promise<string | undefined> {
  const supabase = createClient()
  const { error } = await supabase.rpc("delete_account")
  if (error?.hint === "recent_code") return "Pasó mucho tiempo desde que escribiste el código. Pide otro para seguir."
  if (error) return "No se pudo eliminar tu cuenta y sigue como estaba. Vuelve a intentarlo en un momento."

  await supabase.auth.signOut({ scope: "local" })
  try {
    forgetAccountSchedule()
    window.sessionStorage.setItem(FLASH_STORAGE_KEY, "Tu cuenta quedó desactivada. Para recuperarla, entra antes de 6 meses.")
  } catch {
    // storage unavailable: nothing was kept here
  }
}

/** Deactivates the account, which is erased 6 months later unless the person signs in, after typing a word and then a code sent to its email. */
export function DeleteAccountForm({ email }: { email: string }) {
  const [word, setWord] = useState("")
  const [wordError, setWordError] = useState<string>()
  const [problem, setProblem] = useState<string>()
  const [busy, setBusy] = useState(false)
  /** Set once a code is on its way: seconds before another one can be asked for. */
  const [wait, setWait] = useState<number>()

  const { captcha, getToken } = useCaptcha()

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // Together or letter by letter: "ELIMINAR" and "E L I M I N A R" both count.
    const matches = word.replace(/\s/g, "") === WORD
    setWordError(matches ? undefined : `Escribe ${WORD} completo, en mayúsculas.`)
    if (!matches) return focusFirstInvalid(event.currentTarget)

    setBusy(true)
    setProblem(undefined)
    const { error } = await sendDeletionCode(email, await getToken())
    // Being asked to wait means that a code was sent moments ago, so that one can be typed.
    const askedToWait = error ? serverWait(error) : resendWait(0)
    if (askedToWait) setWait(askedToWait)
    else setProblem(authErrorMessage(error?.code))
    setBusy(false)
  }

  const back = (
    <Link href="/account" className={`${linkClass} justify-self-center`}>
      Volver sin eliminar
    </Link>
  )

  if (wait) {
    return (
      <CodeForm
        type="deletion"
        email={email}
        wait={wait}
        text="Tu cuenta quedará desactivada y se borrará en 6 meses si no vuelves a entrar. Enviamos el código a"
        note="¿No llega? Revisa el correo no deseado."
        onVerified={deleteAccount}
      >
        {back}
      </CodeForm>
    )
  }

  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <Heading title="Eliminar mi cuenta">
        La cuenta <span className="[overflow-wrap:anywhere]">{email}</span> quedará desactivada y se cerrará en todos
        tus dispositivos.
      </Heading>
      <div className="grid gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm">
        <h2 className="font-medium">Antes de seguir</h2>
        <ul className="grid list-disc gap-1.5 pl-4 text-muted-foreground marker:text-muted-foreground/60">
          <li>Tienes 6 meses para arrepentirte: entra con tu correo y tu contraseña, y recuperas todo.</li>
          <li>Si no entras en ese plazo, la cuenta y sus horarios se borran para siempre. Más en la <PrivacyLink />.</li>
          <li>Si quieres conservar un horario, ábrelo y descarga un respaldo desde Exportar.</li>
          <li>Los enlaces que compartiste siguen funcionando. Puedes desactivarlos desde Compartir.</li>
        </ul>
      </div>
      <ConfirmWordField
        word={WORD}
        value={word}
        onChange={setWord}
        error={wordError}
        hint="Después te enviaremos un código a tu correo. Nada cambia hasta que lo escribas."
      />
      <FormError message={problem} />
      {captcha}
      <div className="grid gap-1">
        <SubmitButton busy={busy} busyLabel="Enviando…">
          Enviar código
        </SubmitButton>
        {back}
      </div>
    </form>
  )
}
