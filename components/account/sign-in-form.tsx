"use client"

import Link from "next/link"
import { useState } from "react"

import { authErrorMessage, emailError } from "@/lib/account/validation"
import { FLASH_STORAGE_KEY } from "@/lib/schedule/storage-keys"
import { createClient } from "@/lib/supabase/client"
import { CodeForm } from "./code-form"
import { EmailField, focusFirstInvalid, FormError, Heading, linkClass, PasswordField, SubmitButton } from "./form-parts"

export function SignInForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = { email: emailError(email), password: password ? undefined : "Escribe tu contraseña." }
    setErrors(found)
    if (found.email || found.password) return focusFirstInvalid(event.currentTarget)

    setBusy(true)
    const { error } = await createClient().auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      if (error.code === "email_not_confirmed") setUnconfirmed(true)
      else setErrors({ form: authErrorMessage(error.code) })
      setBusy(false)
      return
    }
    try {
      window.sessionStorage.setItem(FLASH_STORAGE_KEY, "Entraste a tu cuenta.")
    } catch {
      // the message is a courtesy
    }
    // A full load, so no page rendered without the session is reused.
    window.location.assign("/")
  }

  if (unconfirmed) {
    return (
      <CodeForm
        type="email"
        email={email.trim()}
        wait={0}
        text="Falta confirmar tu cuenta. Usa el código que enviamos a"
        note="¿No lo encuentras o ya venció? Pide otro."
      />
    )
  }

  return (
    // method="post" keeps the password out of the address bar if it is sent before React is ready.
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <Heading title="Entrar" />
      <EmailField value={email} onChange={setEmail} error={errors.email} />
      <PasswordField
        label="Contraseña"
        autoComplete="current-password"
        value={password}
        onChange={setPassword}
        error={errors.password}
      />
      <FormError message={errors.form} />
      <SubmitButton busy={busy} busyLabel="Entrando…">
        Entrar
      </SubmitButton>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <Link href="/signup" className={linkClass}>
          Crear una cuenta
        </Link>
        <Link href="/recover" className={linkClass}>
          Olvidé mi contraseña
        </Link>
      </div>
    </form>
  )
}
