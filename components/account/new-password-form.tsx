"use client"

import { useState } from "react"

import { authErrorMessage, MIN_PASSWORD_LENGTH, newPasswordError } from "@/lib/account/validation"
import { createClient } from "@/lib/supabase/client"
import { focusFirstInvalid, FormError, Heading, PasswordField, SubmitButton } from "./form-parts"

export function NewPasswordForm({ email }: { email: string }) {
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ password?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = newPasswordError(password)
    setErrors({ password: found })
    if (found) return focusFirstInvalid(event.currentTarget)

    setBusy(true)
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password })
    if (error) {
      // An old session is not enough to change it: the code of "recover" proves who it is.
      if (error.code === "reauthentication_needed") return window.location.assign("/recover")
      setErrors({ form: authErrorMessage(error.code) })
      setBusy(false)
      return
    }
    // Whoever knew the old password should not stay signed in.
    const { error: signOutError } = await supabase.auth.signOut({ scope: "others" })
    window.location.assign(signOutError ? "/account" : "/account?password=changed")
  }

  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <Heading title="Elige otra contraseña">
        Para la cuenta <span className="[overflow-wrap:anywhere]">{email}</span>.
      </Heading>
      {/* Lets password managers know which account the new password belongs to. */}
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      <PasswordField
        label="Contraseña nueva"
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
        error={errors.password}
        hint={`Al menos ${MIN_PASSWORD_LENGTH} caracteres.`}
      />
      <FormError message={errors.form} />
      <SubmitButton busy={busy} busyLabel="Guardando…">
        Guardar contraseña
      </SubmitButton>
    </form>
  )
}
