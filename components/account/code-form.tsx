"use client"

import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { authErrorMessage, CODE_LENGTH, codeError } from "@/lib/account/validation"
import { createClient } from "@/lib/supabase/client"
import { CodeField, focusFirstInvalid, FormError, Heading, SubmitButton } from "./form-parts"

const DESTINATION = { email: "/account?confirmed=1", recovery: "/account/password" }

/**
 * Second step of signing up and of recovering a password: type the code we emailed. It replaces
 * the first form in the same page, so it takes the focus.
 */
export function CodeForm({
  type,
  email,
  text,
  note,
  children,
}: {
  type: keyof typeof DESTINATION
  email: string
  text: string
  note: string
  children?: React.ReactNode
}) {
  const [code, setCode] = useState("")
  const [errors, setErrors] = useState<{ code?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)
  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState("")
  useEffect(() => document.getElementById("code")?.focus(), [])

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const found = codeError(code)
    setErrors({ code: found })
    setResent("")
    if (found) return focusFirstInvalid(form)

    setBusy(true)
    const { error } = await createClient().auth.verifyOtp({ type, email, token: code })
    if (!error) return window.location.assign(DESTINATION[type])
    setBusy(false)
    if (error.code !== "otp_expired") return setErrors({ form: authErrorMessage(error.code) })
    // Supabase gives the same answer for a wrong code and for an expired one.
    setErrors({ code: "Ese código no coincide o ya venció. Revísalo o pide otro." })
    focusFirstInvalid(form)
  }

  const resend = async () => {
    setResending(true)
    setResent("")
    setErrors({})
    const { auth } = createClient()
    const { error } =
      type === "email" ? await auth.resend({ type: "signup", email }) : await auth.resetPasswordForEmail(email)
    if (error) {
      setErrors({ form: authErrorMessage(error.code) })
    } else {
      setCode("")
      setResent("Listo. Usa el código del último correo: el anterior ya no sirve.")
    }
    setResending(false)
  }

  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <Heading title="Escribe el código">
        {text} <strong className="font-medium text-foreground [overflow-wrap:anywhere]">{email}</strong>.
      </Heading>
      <CodeField
        value={code}
        onChange={setCode}
        error={errors.code}
        hint={`Son ${CODE_LENGTH} números. Vence en una hora.`}
      />
      <FormError message={errors.form} />
      <SubmitButton busy={busy} busyLabel="Revisando…">
        Continuar
      </SubmitButton>
      <p className="text-sm text-muted-foreground text-pretty">{note}</p>
      <div className="grid gap-2">
        <Button type="button" variant="outline" onClick={resend} disabled={resending} className="h-11 w-full">
          {resending ? "Enviando…" : "Enviar otro código"}
        </Button>
        <p role="status" className="text-[13px] text-muted-foreground">
          {resent}
        </p>
      </div>
      {children}
    </form>
  )
}
