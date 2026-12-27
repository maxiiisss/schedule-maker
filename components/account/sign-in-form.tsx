"use client"

import Link from "next/link"
import { useState } from "react"

import { buttonVariants } from "@/components/ui/button"
import { authErrorMessage, emailError } from "@/lib/account/validation"
import { FLASH_STORAGE_KEY } from "@/lib/schedule/storage-keys"
import { createClient, keepSession, RESTORED_MESSAGE, restoreAccount } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"
import { CodeForm } from "./code-form"
import { EmailField, focusFirstInvalid, FormError, Heading, KeepSessionField, linkClass, PasswordField, SubmitButton } from "./form-parts"
import { useCaptcha } from "./use-captcha"

export function SignInForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [keep, setKeep] = useState(false)
  const [busy, setBusy] = useState(false)

  const { captcha, getToken } = useCaptcha()

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const found = { email: emailError(email), password: password ? undefined : "Escribe tu contraseña." }
    setErrors(found)
    if (found.email || found.password) return focusFirstInvalid(event.currentTarget)

    setBusy(true)
    keepSession(keep)
    const { error } = await createClient().auth.signInWithPassword({
      email: email.trim(),
      password,
      options: { captchaToken: await getToken() },
    })
    if (error) {
      if (error.code === "email_not_confirmed") setUnconfirmed(true)
      else setErrors({ form: authErrorMessage(error.code) })
      setBusy(false)
      return
    }
    const restored = await restoreAccount()
    try {
      window.sessionStorage.setItem(FLASH_STORAGE_KEY, restored ? RESTORED_MESSAGE : "Entraste a tu cuenta.")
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
      <Heading title="Guarda varios horarios con tu cuenta">
        Entra o crea una para tener más de un horario y verlos en todos tus dispositivos. Es opcional.
      </Heading>
      <EmailField value={email} onChange={setEmail} error={errors.email} />
      <div className="relative">
        <PasswordField
          label="Contraseña"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          error={errors.password}
        />
        {/* Beside the label, but after the field for the keyboard. */}
        <Link href="/recover" className={cn(linkClass, "absolute -top-[18px] right-0 items-end pb-1.5")}>
          Olvidé mi contraseña
        </Link>
      </div>
      <KeepSessionField checked={keep} onChange={setKeep} />
      <FormError message={errors.form} />
      {captcha}
      <SubmitButton busy={busy} busyLabel="Entrando…">
        Entrar
      </SubmitButton>
      <div className="-mt-2 grid gap-3">
        <Link href="/signup" className={cn(buttonVariants({ variant: "outline" }), "h-11 w-full")}>
          Crear una cuenta
        </Link>
        <p aria-hidden className="flex items-center gap-3 text-[13px] text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
          o
        </p>
        <Link
          href="/"
          aria-describedby="without-account"
          className={cn(buttonVariants({ variant: "outline" }), "h-11 w-full")}
        >
          Seguir sin cuenta
        </Link>
        <p id="without-account" className="text-center text-[13px] text-muted-foreground text-balance">
          Tendrás un solo horario, guardado en este dispositivo.
        </p>
      </div>
    </form>
  )
}
