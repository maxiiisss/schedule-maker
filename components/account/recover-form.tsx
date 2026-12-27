"use client"

import Link from "next/link"
import { useState } from "react"

import { authErrorMessage, emailError } from "@/lib/account/validation"
import { createClient } from "@/lib/supabase/client"
import { CodeForm } from "./code-form"
import { EmailField, focusFirstInvalid, FormError, Heading, linkClass, SubmitButton } from "./form-parts"

export function RecoverForm() {
  const [email, setEmail] = useState("")
  const [errors, setErrors] = useState<{ email?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = emailError(email)
    setErrors({ email: found })
    if (found) return focusFirstInvalid(event.currentTarget)

    setBusy(true)
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim())
    if (error) setErrors({ form: authErrorMessage(error.code) })
    else setSent(true)
    setBusy(false)
  }

  if (sent) {
    return (
      <CodeForm
        type="recovery"
        email={email.trim()}
        text="Para elegir otra contraseña, usa el código que enviamos a"
        note="¿No llega? Revisa el correo no deseado y que la dirección esté bien escrita. Solo llega si ese correo tiene una cuenta."
      >
        <Link href="/entrar" className={`${linkClass} justify-self-start`}>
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
      <SubmitButton busy={busy} busyLabel="Enviando…">
        Enviar código
      </SubmitButton>
      <Link href="/entrar" className={`${linkClass} justify-self-start`}>
        Volver a Entrar
      </Link>
    </form>
  )
}
