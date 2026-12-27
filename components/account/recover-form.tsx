"use client"

import Link from "next/link"
import { useState } from "react"

import { resendWait, serverWait } from "@/lib/account/resend"
import { authErrorMessage, emailError } from "@/lib/account/validation"
import { createClient } from "@/lib/supabase/client"
import { CodeForm } from "./code-form"
import { EmailField, focusFirstInvalid, FormError, Heading, linkClass, SubmitButton } from "./form-parts"
import { useCaptcha } from "./use-captcha"

export function RecoverForm() {
  const [email, setEmail] = useState("")
  const [errors, setErrors] = useState<{ email?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)
  /** Set once a code is on its way: seconds before another one can be asked for. */
  const [wait, setWait] = useState<number>()

  const { captcha, getToken } = useCaptcha()

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = emailError(email)
    setErrors({ email: found })
    if (found) return focusFirstInvalid(event.currentTarget)

    setBusy(true)
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      captchaToken: await getToken(),
    })
    // Being asked to wait means that a code was sent moments ago, so that one can be typed.
    const askedToWait = error ? serverWait(error) : resendWait(0)
    if (askedToWait) setWait(askedToWait)
    else setErrors({ form: authErrorMessage(error?.code) })
    setBusy(false)
  }

  if (wait) {
    return (
      <CodeForm
        type="recovery"
        email={email.trim()}
        wait={wait}
        text="Para elegir otra contraseña, usa el código que enviamos a"
        note="¿No llega? Revisa el correo no deseado y que la dirección esté bien escrita. Solo llega si ese correo tiene una cuenta."
      >
        <Link href="/login" className={`${linkClass} justify-self-start`}>
          Volver a Entrar
        </Link>
      </CodeForm>
    )
  }

  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <Heading title="Recuperar contraseña">Te enviaremos un código para elegir otra.</Heading>
      <EmailField value={email} onChange={setEmail} error={errors.email} />
      <FormError message={errors.form} />
      {captcha}
      <SubmitButton busy={busy} busyLabel="Enviando…">
        Enviar código
      </SubmitButton>
      <Link href="/login" className={`${linkClass} justify-self-start`}>
        Volver a Entrar
      </Link>
    </form>
  )
}
