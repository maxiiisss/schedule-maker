"use client"

import Link from "next/link"
import { useState } from "react"

import { resendWait, serverWait } from "@/lib/account/resend"
import { authErrorMessage, emailError, MIN_PASSWORD_LENGTH, newPasswordError } from "@/lib/account/validation"
import { PrivacyLink } from "@/components/privacy-link"
import { createClient, keepSession } from "@/lib/supabase/client"
import { CodeForm } from "./code-form"
import { EmailField, focusFirstInvalid, FormError, Heading, KeepSessionField, linkClass, PasswordField, SubmitButton } from "./form-parts"
import { useCaptcha } from "./use-captcha"

export function SignUpForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [keep, setKeep] = useState(false)
  const [busy, setBusy] = useState(false)
  /** Set once a code is on its way: seconds before another one can be asked for. */
  const [wait, setWait] = useState<number>()

  const { captcha, getToken } = useCaptcha()

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = { email: emailError(email), password: newPasswordError(password) }
    setErrors(found)
    if (found.email || found.password) return focusFirstInvalid(event.currentTarget)

    setBusy(true)
    keepSession(keep)
    const { error } = await createClient().auth.signUp({
      email: email.trim(),
      password,
      options: { captchaToken: await getToken() },
    })
    // An email that already has an account must look the same as a new one.
    // Being asked to wait means that a code was sent moments ago, so that one can be typed.
    const askedToWait = error ? serverWait(error) : resendWait(0)
    if (askedToWait) setWait(askedToWait)
    else if (error && error.code !== "user_already_exists") setErrors({ form: authErrorMessage(error.code) })
    else setWait(resendWait(0))
    setBusy(false)
  }

  // Someone else could have signed up with this email before its owner did, and Supabase keeps that
  // first password. Only the owner gets the code, so the password that counts is the one typed here.
  const claimAccount = async () => {
    const { auth } = createClient()
    const { error } = await auth.updateUser({ password })
    if (error && error.code !== "same_password") return authErrorMessage(error.code)
    await auth.signOut({ scope: "others" })
  }

  if (wait) {
    // The same screen whether or not the email already had an account, so nobody can find out.
    return (
      <CodeForm
        type="email"
        email={email.trim()}
        wait={wait}
        text="Para activar tu cuenta, usa el código que enviamos a"
        onVerified={claimAccount}
        note="¿No llega? Revisa el correo no deseado. Si ya tenías una cuenta con este correo, no te enviaremos nada: entra con tu contraseña."
      >
        <Link href="/login" className={`${linkClass} justify-self-start`}>
          Ir a Entrar
        </Link>
      </CodeForm>
    )
  }

  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <Heading title="Crear una cuenta">
        Guarda varios horarios y velos en todos tus dispositivos. Es opcional.
      </Heading>
      <EmailField value={email} onChange={setEmail} error={errors.email} />
      <PasswordField
        label="Contraseña"
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
        error={errors.password}
        hint={`Al menos ${MIN_PASSWORD_LENGTH} caracteres.`}
      />
      <KeepSessionField checked={keep} onChange={setKeep} />
      <FormError message={errors.form} />
      {captcha}
      <div className="grid gap-2.5">
        <p className="text-[13px] text-muted-foreground text-pretty">
          Al crear la cuenta aceptas que guardemos tu correo y tus horarios como explica el <PrivacyLink />.
        </p>
        <SubmitButton busy={busy} busyLabel="Creando cuenta…">
          Crear cuenta
        </SubmitButton>
      </div>
      <Link href="/login" className={`${linkClass} justify-self-start`}>
        Ya tengo una cuenta
      </Link>
    </form>
  )
}
