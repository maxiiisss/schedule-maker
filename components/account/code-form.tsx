"use client"

import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { useCountdown } from "@/hooks/use-countdown"
import { formatWait, resendWait, serverWait } from "@/lib/account/resend"
import { authErrorMessage, CODE_LENGTH, codeError } from "@/lib/account/validation"
import { FLASH_STORAGE_KEY } from "@/lib/schedule/storage-keys"
import { createClient, RESTORED_MESSAGE, restoreAccount, sendDeletionCode } from "@/lib/supabase/client"
import { CodeField, focusFirstInvalid, FormError, Heading, SubmitButton } from "./form-parts"
import { useCaptcha } from "./use-captcha"

const DESTINATION = { email: "/", recovery: "/account/password", deletion: "/" }

/** Shown by the schedule page, which is where people land. */
function leaveMessage(message: string) {
  try {
    window.sessionStorage.setItem(FLASH_STORAGE_KEY, message)
  } catch {
    // storage unavailable: skip the message
  }
}

/**
 * Second step of signing up, of recovering a password and of deleting the account: type the code we emailed. It replaces
 * the first form in the same page, so it takes the focus.
 */
export function CodeForm({
  type,
  email,
  text,
  note,
  wait,
  onVerified,
  children,
}: {
  type: keyof typeof DESTINATION
  email: string
  text: string
  note: string
  /** Seconds before another code can be asked for; 0 when none was sent just now. */
  wait: number
  /** What is left to do before leaving. Returns a message if it could not be done. */
  onVerified?: () => Promise<string | undefined>
  children?: React.ReactNode
}) {
  const [code, setCode] = useState("")
  const [errors, setErrors] = useState<{ code?: string; form?: string }>({})
  const [busy, setBusy] = useState(false)
  const [resending, setResending] = useState(false)
  // State only changes on the next render: this also stops presses that arrive before it.
  const sending = useRef(false)
  // A code works once: trying the last step again must not send it again.
  const verified = useRef("")
  const [resent, setResent] = useState("")
  const [tooSoon, setTooSoon] = useState("")
  const [timesSent, setTimesSent] = useState(0)
  const [left, startWait] = useCountdown(wait)
  useEffect(() => document.getElementById("code")?.focus(), [])

  const { captcha, getToken } = useCaptcha()

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const found = codeError(code)
    setErrors({ code: found })
    setResent("")
    if (found) return focusFirstInvalid(form)

    setBusy(true)
    const { error } =
      verified.current === code
        ? { error: null }
        : await createClient().auth.verifyOtp({ type: type === "recovery" ? type : "email", email, token: code })
    if (!error) {
      verified.current = code
      const problem = await onVerified?.()
      if (problem) {
        setBusy(false)
        return setErrors({ form: problem })
      }
      if (type === "email") leaveMessage("Tu cuenta está lista. Tu horario se guarda en ella.")
      // Recovering the password signs in too, so it also brings back an account that was to be deleted.
      if (type === "recovery" && (await restoreAccount())) leaveMessage(RESTORED_MESSAGE)
      return window.location.assign(DESTINATION[type])
    }
    setBusy(false)
    if (error.code !== "otp_expired") return setErrors({ form: authErrorMessage(error.code) })
    // Supabase gives the same answer for a wrong code and for an expired one.
    setErrors({ code: "Ese código no coincide o ya venció. Revísalo o pide otro." })
    focusFirstInvalid(form)
  }

  const resend = async () => {
    if (sending.current) return
    if (left > 0) return setTooSoon(`Espera ${formatWait(left)} para pedir otro código.`)
    sending.current = true
    setResending(true)
    setTooSoon("")
    setResent("")
    setErrors({})
    const { auth } = createClient()
    const captchaToken = await getToken()
    const { error } =
      type === "email"
        ? await auth.resend({ type: "signup", email, options: { captchaToken } })
        : type === "recovery"
          ? await auth.resetPasswordForEmail(email, { captchaToken })
          : await sendDeletionCode(email, captchaToken)
    const askedToWait = error && serverWait(error)
    if (askedToWait) {
      startWait(askedToWait)
      setResent("Ya te enviamos un código hace poco. Revisa tu correo.")
    } else if (error) {
      setErrors({ form: authErrorMessage(error.code) })
    } else {
      setCode("")
      // The first wait was for the code that brought people here.
      startWait(resendWait(timesSent + 1))
      setTimesSent(timesSent + 1)
      setResent("Listo. Usa el código del último correo: el anterior ya no sirve.")
    }
    sending.current = false
    setResending(false)
  }

  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <Heading title={type === "deletion" ? "Escribe el código para eliminar tu cuenta" : "Escribe el código"}>
        {text} <strong className="font-medium text-foreground [overflow-wrap:anywhere]">{email}</strong>.
      </Heading>
      <CodeField
        value={code}
        onChange={setCode}
        error={errors.code}
        hint={`Son ${CODE_LENGTH} números. Vence en 15 minutos.`}
      />
      <FormError message={errors.form} />
      {type === "deletion" ? (
        <SubmitButton busy={busy} busyLabel="Eliminando…" variant="destructive">
          Eliminar mi cuenta
        </SubmitButton>
      ) : (
        <SubmitButton busy={busy} busyLabel="Revisando…">
          Continuar
        </SubmitButton>
      )}
      <p className="text-sm text-muted-foreground text-pretty">{note}</p>
      {captcha}
      <div className="grid gap-2">
        {/* aria-disabled instead of disabled: the button keeps the focus and can say how long to wait. */}
        <Button
          type="button"
          variant="outline"
          onClick={resend}
          aria-disabled={resending || left > 0}
          className="h-11 w-full aria-disabled:cursor-not-allowed aria-disabled:text-muted-foreground aria-disabled:hover:bg-secondary aria-disabled:active:scale-100!"
        >
          {resending ? "Enviando…" : "Enviar otro código"}
          {!resending && left > 0 ? (
            // Hidden from screen readers, which would read the name again every second.
            <span aria-hidden>en {formatWait(left)}</span>
          ) : null}
        </Button>
        <p role="status" className="text-[13px] text-muted-foreground">
          {resent}
        </p>
        {/* The button already shows the time; this says it to screen readers when it is pressed early. */}
        <p role="status" className="sr-only">
          {tooSoon}
        </p>
      </div>
      {children}
    </form>
  )
}
