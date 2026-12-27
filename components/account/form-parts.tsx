"use client"

import { Check, Eye, EyeOff } from "lucide-react"
import { Fragment, useState } from "react"

import { Button } from "@/components/ui/button"
import { CODE_LENGTH } from "@/lib/account/validation"

export const linkClass =
  "inline-flex min-h-11 items-center rounded text-sm font-medium text-sky underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

const inputClass =
  "h-11 w-full rounded-md border border-input bg-card px-3 text-base text-foreground transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 aria-[invalid=true]:border-destructive"

export function Heading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <h1 className="text-[22px] font-semibold tracking-tight text-balance">{title}</h1>
      {children ? <p className="text-sm text-muted-foreground text-pretty">{children}</p> : null}
    </div>
  )
}

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="rounded-md border border-sky/30 bg-sky/10 px-3 py-2.5 text-sm text-pretty">
      {children}
    </p>
  )
}

/** Always in the page, so screen readers announce the message when it appears. */
export function FormError({ message }: { message?: string }) {
  return (
    <div role="alert" className="empty:-mt-5">
      {message ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive text-pretty">
          {message}
        </p>
      ) : null}
    </div>
  )
}

interface FieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: string
  error?: string
  hint?: string
}

function describedBy({ id, error, hint }: FieldProps) {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined
}

function FieldFrame({ children, ...field }: FieldProps & { children: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={field.id} className="text-sm font-medium">
        {field.label}
      </label>
      {children}
      {field.error ? (
        <p id={`${field.id}-error`} className="text-[13px] font-medium text-destructive">
          {field.error}
        </p>
      ) : field.hint ? (
        <p id={`${field.id}-hint`} className="text-[13px] text-muted-foreground">
          {field.hint}
        </p>
      ) : null}
    </div>
  )
}

export function EmailField(props: Omit<FieldProps, "id" | "label" | "autoComplete">) {
  const field = { ...props, id: "email", label: "Correo", autoComplete: "email" }
  return (
    <FieldFrame {...field}>
      <input
        id={field.id}
        name="email"
        type="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        autoComplete={field.autoComplete}
        value={field.value}
        onChange={(event) => field.onChange(event.target.value)}
        aria-invalid={Boolean(field.error)}
        aria-describedby={describedBy(field)}
        className={inputClass}
      />
    </FieldFrame>
  )
}

/** A word to type on purpose, before something that cannot be undone. */
export function ConfirmWordField({ word, ...props }: Omit<FieldProps, "id" | "label" | "autoComplete"> & { word: string }) {
  const field = { ...props, id: "confirm-word", label: `Escribe ${word} en mayúsculas para confirmar`, autoComplete: "off" }
  return (
    <FieldFrame {...field}>
      <input
        id={field.id}
        name="confirm-word"
        type="text"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        autoComplete={field.autoComplete}
        value={field.value}
        onChange={(event) => field.onChange(event.target.value.toUpperCase())}
        aria-invalid={Boolean(field.error)}
        aria-describedby={describedBy(field)}
        className={`${inputClass} font-medium tracking-[0.2em]`}
      />
    </FieldFrame>
  )
}

/**
 * One box per digit, as XXX - XXX. The boxes only draw what a single real input over them holds, so
 * pasting, the code suggested by the phone and screen readers work as in any other field.
 */
export function CodeField(props: Omit<FieldProps, "id" | "label" | "autoComplete">) {
  const field = { ...props, id: "code", label: "Código", autoComplete: "one-time-code" }
  const setDigits = (text: string) => field.onChange(text.replace(/\D/g, "").slice(0, CODE_LENGTH))
  const active = Math.min(field.value.length, CODE_LENGTH - 1)

  return (
    <FieldFrame {...field}>
      <div className="group relative">
        <div aria-hidden className="flex items-center gap-1.5 sm:gap-2">
          {Array.from({ length: CODE_LENGTH }, (_, index) => (
            <Fragment key={index}>
              {index === CODE_LENGTH / 2 ? <span className="h-0.5 w-3 shrink-0 rounded-full bg-muted-foreground" /> : null}
              <span
                data-active={index === active}
                className={`grid h-14 min-w-0 flex-1 place-items-center rounded-md border bg-card text-2xl font-semibold tabular-nums transition-colors group-focus-within:data-[active=true]:border-ring group-focus-within:data-[active=true]:ring-[3px] group-focus-within:data-[active=true]:ring-ring/25 ${field.error ? "border-destructive" : "border-input"}`}
              >
                {field.value[index] ??
                  (index === active ? (
                    <span className="hidden h-6 w-0.5 rounded-full bg-foreground group-focus-within:block motion-safe:animate-pulse" />
                  ) : null)}
              </span>
            </Fragment>
          ))}
        </div>
        <input
          id={field.id}
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete={field.autoComplete}
          value={field.value}
          onChange={(event) => setDigits(event.target.value)}
          // A pasted code replaces what was there, whichever box was pressed.
          onPaste={(event) => {
            event.preventDefault()
            setDigits(event.clipboardData.getData("text"))
          }}
          // The caret is not visible, so it always stays after the last digit.
          onSelect={(event) => {
            const { value, selectionStart, selectionEnd } = event.currentTarget
            if (selectionStart === selectionEnd && selectionEnd !== value.length) {
              event.currentTarget.setSelectionRange(value.length, value.length)
            }
          }}
          aria-invalid={Boolean(field.error)}
          aria-describedby={describedBy(field)}
          className="absolute inset-0 size-full cursor-text rounded-md bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent"
        />
      </div>
    </FieldFrame>
  )
}

export function PasswordField(field: Omit<FieldProps, "id">) {
  const [shown, setShown] = useState(false)
  const full = { ...field, id: "password" }
  return (
    <FieldFrame {...full}>
      <div className="relative">
        <input
          id={full.id}
          name="password"
          type={shown ? "text" : "password"}
          autoCapitalize="none"
          spellCheck={false}
          autoComplete={full.autoComplete}
          value={full.value}
          onChange={(event) => full.onChange(event.target.value)}
          aria-invalid={Boolean(full.error)}
          aria-describedby={describedBy(full)}
          className={`${inputClass} pr-12`}
        />
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-label={shown ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        >
          {shown ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        </button>
      </div>
    </FieldFrame>
  )
}

export function SubmitButton({
  busy,
  busyLabel,
  variant,
  children,
}: {
  busy: boolean
  busyLabel: string
  variant?: "destructive"
  children: string
}) {
  return (
    <Button type="submit" variant={variant} disabled={busy} className="h-11 w-full">
      {busy ? busyLabel : children}
    </Button>
  )
}

/** Whether to stay signed in after closing the browser. */
export function KeepSessionField({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="-my-1.5 flex min-h-11 cursor-pointer items-center gap-3 rounded-md py-1 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        aria-describedby="keep-session-hint"
        className="sr-only"
      />
      <span
        aria-hidden
        className={`grid size-5 shrink-0 place-items-center rounded-md border transition-colors ${checked ? "border-primary bg-primary text-white" : "border-input bg-card"}`}
      >
        {checked ? <Check className="size-3.5" strokeWidth={3} /> : null}
      </span>
      <span>
        <span className="block text-sm font-medium">Mantener la sesión iniciada</span>
        <span id="keep-session-hint" className="block text-[13px] text-muted-foreground">
          Desmárcala si el dispositivo no es tuyo.
        </span>
      </span>
    </label>
  )
}

/** Moves the focus to the first field with an error, once it has been marked. */
export function focusFirstInvalid(form: HTMLFormElement) {
  requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())
}
