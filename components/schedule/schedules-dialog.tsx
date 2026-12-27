"use client"

import { Pencil, Trash2 } from "lucide-react"
import { useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { mainSchedule, type SavedSchedule } from "@/lib/account/schedule-changes"
import { MAX_NAME, MAX_SCHEDULES, type ScheduleSync, type SyncResult } from "@/lib/account/schedule-sync"
import { getCourseGroups } from "@/lib/schedule/courses"
import type { Course } from "@/lib/schedule/types"
import { cn } from "@/lib/utils"
import { Modal } from "./modal"

export const PROBLEM: Record<Exclude<SyncResult, "ok">, string> = {
  offline: "No se pudo conectar con tu cuenta. Revisa tu conexión y vuelve a intentarlo.",
  limit: `Puedes tener hasta ${MAX_SCHEDULES} horarios. Elimina uno para agregar otro.`,
}

export function countCourses(courses: Course[]): string {
  const count = getCourseGroups(courses).length
  return count === 0 ? "Sin ramos" : count === 1 ? "1 ramo" : `${count} ramos`
}

/** Runs one change at a time and keeps the message when it fails. */
function useAction() {
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState("")
  const run = async (action: () => Promise<SyncResult>, done: () => void) => {
    if (busy) return
    setBusy(true)
    setProblem("")
    const result = await action()
    setBusy(false)
    if (result === "ok") done()
    else setProblem(PROBLEM[result])
  }
  return { busy, problem, run, clear: () => setProblem("") }
}

function Problem({ children }: { children: string }) {
  return (
    <p role="alert" className="text-[13px] font-medium text-destructive text-pretty empty:hidden">
      {children}
    </p>
  )
}

interface NameFormProps {
  label: string
  initial: string
  action: string
  busyAction: string
  onSave: (name: string) => Promise<SyncResult>
  onDone: () => void
  onCancel?: () => void
}

function NameForm({ label, initial, action, busyAction, onSave, onDone, onCancel }: NameFormProps) {
  const [name, setName] = useState(initial)
  const [missing, setMissing] = useState(false)
  const { busy, problem, run } = useAction()
  const input = useRef<HTMLInputElement>(null)

  return (
    <form
      noValidate
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        const clean = name.trim()
        setMissing(!clean)
        if (!clean) return input.current?.focus()
        void run(() => onSave(clean), onDone)
      }}
    >
      <div className="grid gap-1.5">
        <label htmlFor="schedule-name" className="text-sm font-medium">
          {label}
        </label>
        <input
          ref={input}
          id="schedule-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={MAX_NAME}
          autoComplete="off"
          autoFocus={Boolean(onCancel)}
          aria-invalid={missing}
          aria-describedby={missing ? "schedule-name-error" : undefined}
          className="h-11 w-full rounded-md border border-input bg-card px-3 text-base transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 aria-[invalid=true]:border-destructive"
        />
        {missing ? (
          <p id="schedule-name-error" className="text-[13px] font-medium text-destructive">
            Escribe un nombre.
          </p>
        ) : null}
      </div>
      <Problem>{problem}</Problem>
      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel} className="h-11 px-4">
            Cancelar
          </Button>
        ) : null}
        <Button type="submit" disabled={busy} className="h-11 px-4">
          {busy ? busyAction : action}
        </Button>
      </div>
    </form>
  )
}

export function NewScheduleDialog({
  open,
  onClose,
  sync,
  onCreated,
}: {
  open: boolean
  onClose: () => void
  sync: ScheduleSync
  onCreated: (name: string) => void
}) {
  const created = useRef("")
  return (
    <Modal open={open} onClose={onClose} title="Nuevo horario" description="Parte vacío. El que tienes ahora queda guardado.">
      <NameForm
        label="Nombre, por ejemplo «Segundo semestre»"
        initial=""
        action="Crear horario"
        busyAction="Creando…"
        onSave={(name) => {
          created.current = name
          return sync.create(name)
        }}
        onDone={() => {
          onClose()
          onCreated(created.current)
        }}
      />
    </Modal>
  )
}

const iconButton =
  "grid size-11 shrink-0 place-items-center rounded-md text-muted-foreground transition-[color,background-color,scale] duration-150 active:scale-[0.96] hover:bg-white/[0.07] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"

function ScheduleRow({
  schedule,
  onScreen,
  removable,
  sync,
  onRemoved,
}: {
  schedule: SavedSchedule
  onScreen: boolean
  removable: boolean
  sync: ScheduleSync
  onRemoved: () => void
}) {
  const [mode, setMode] = useState<"show" | "rename" | "remove">("show")
  const { busy, problem, run, clear } = useAction()
  const row = useRef<HTMLLIElement>(null)
  const back = () => {
    clear()
    setMode("show")
    // The button that had the focus is gone: go back to the one that opened this.
    requestAnimationFrame(() => row.current?.querySelector("button")?.focus())
  }

  return (
    <li ref={row} className="py-2 first:pt-0 last:pb-0">
      {mode === "rename" ? (
        <NameForm
          label={`Nuevo nombre de «${schedule.name}»`}
          initial={schedule.name}
          action="Guardar nombre"
          busyAction="Guardando…"
          onSave={(name) => sync.rename(schedule.id, name)}
          onDone={back}
          onCancel={back}
        />
      ) : mode === "remove" ? (
        <div className="grid gap-3">
          <p className="text-sm text-pretty">
            ¿Eliminar «{schedule.name}» de tu cuenta? {schedule.courses.length > 0 ? `Tiene ${countCourses(schedule.courses)}. ` : ""}
            No se puede deshacer.
          </p>
          <Problem>{problem}</Problem>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" autoFocus onClick={back} className="h-11 px-4">
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={busy}
              onClick={() => void run(() => sync.remove(schedule.id), onRemoved)}
              className="h-11 px-4"
            >
              {busy ? "Eliminando…" : "Eliminar horario"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{schedule.name}</p>
            <p className="text-[13px] text-muted-foreground">
              {countCourses(schedule.courses)}
              {onScreen ? ", lo estás viendo" : ""}
            </p>
          </div>
          <button type="button" aria-label={`Cambiar el nombre de ${schedule.name}`} onClick={() => setMode("rename")} className={cn(iconButton, "hover:text-foreground")}>
            <Pencil className="size-4" aria-hidden />
          </button>
          {removable ? (
            <button type="button" aria-label={`Eliminar ${schedule.name}`} onClick={() => setMode("remove")} className={cn(iconButton, "-mr-3 hover:text-destructive")}>
              <Trash2 className="size-4" aria-hidden />
            </button>
          ) : null}
        </div>
      )}
    </li>
  )
}

export function ManageSchedulesDialog({
  open,
  onClose,
  sync,
  schedules,
  activeId,
}: {
  open: boolean
  onClose: () => void
  sync: ScheduleSync
  schedules: SavedSchedule[]
  activeId: string | null
}) {
  const list = useRef<HTMLUListElement>(null)
  const [removed, setRemoved] = useState("")
  return (
    <Modal open={open} onClose={onClose} title="Mis horarios" description="Están en tu cuenta y los ves en cualquier dispositivo.">
      <p role="status" className="sr-only">
        {removed}
      </p>
      <ul ref={list} className="divide-y divide-border">
        {schedules.map((schedule) => (
          <ScheduleRow
            key={schedule.id}
            schedule={schedule}
            onScreen={schedule.id === activeId}
            removable={schedules.length > 1}
            sync={sync}
            onRemoved={() => {
              setRemoved(`«${schedule.name}» eliminado.`)
              // The button that had the focus went away with its row.
              requestAnimationFrame(() => list.current?.querySelector("button")?.focus())
            }}
          />
        ))}
      </ul>
    </Modal>
  )
}

/** Shown when this browser has a schedule the account does not. */
export function ChooseScheduleDialog({
  open,
  onClose,
  sync,
  schedules,
  courses,
  onChosen,
}: {
  open: boolean
  onClose: () => void
  sync: ScheduleSync
  schedules: SavedSchedule[]
  courses: Course[]
  onChosen: (message: string) => void
}) {
  const [use, setUse] = useState<"account" | "device">("account")
  const [keep, setKeep] = useState(true)
  const { busy, problem, run } = useAction()
  const latest = mainSchedule(schedules)
  if (!latest) return null
  const others = schedules.length - 1

  const options = [
    {
      value: "account" as const,
      title: "El de mi cuenta",
      detail: `«${latest.name}», ${countCourses(latest.courses).toLowerCase()}${others > 0 ? ` (y ${others} más en tu cuenta)` : ""}`,
    },
    { value: "device" as const, title: "El de este dispositivo", detail: countCourses(courses) },
  ]
  const names = getCourseGroups(courses).map((group) => group.title)
  const preview = names.slice(0, 3).join(", ") + (names.length > 3 ? "…" : "")

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const save = use === "device" || keep
    void run(
      () => sync.choose(use, latest.id, save ? "Horario de este dispositivo" : null),
      () => {
        onClose()
        onChosen(
          use === "device"
            ? "Listo. El otro sigue en tu cuenta."
            : save
              ? "Listo. El de este dispositivo también quedó en tu cuenta."
              : "Listo. Estás viendo el de tu cuenta.",
        )
      },
    )
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="¿Qué horario quieres usar?"
      description="En este dispositivo hay un horario distinto al de tu cuenta."
    >
      <form onSubmit={submit} className="grid gap-4">
        <fieldset className="grid gap-2">
          <legend className="sr-only">Horario que quieres usar</legend>
          {options.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-start gap-3 rounded-md border border-input bg-card px-3 py-3 transition-colors hover:bg-muted has-checked:border-ring has-checked:bg-primary/10 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <input
                type="radio"
                name="use"
                value={option.value}
                checked={use === option.value}
                onChange={() => setUse(option.value)}
                className="mt-0.5 size-4 shrink-0 accent-primary outline-none"
              />
              <span className="grid min-w-0 gap-0.5">
                <span className="text-sm font-medium">{option.title}</span>
                <span className="text-[13px] text-muted-foreground [overflow-wrap:anywhere]">
                  {option.detail}
                  {option.value === "device" && preview ? `: ${preview}` : ""}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        {use === "account" ? (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={keep}
              onChange={(event) => setKeep(event.target.checked)}
              className="size-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
            Guardar también el de este dispositivo en mi cuenta
          </label>
        ) : null}
        <p className={cn("text-[13px] text-pretty", use === "account" && !keep ? "font-medium text-destructive" : "text-muted-foreground")}>
          {use === "device"
            ? "Se agregará a tu cuenta. El que ya tenías ahí no se borra."
            : keep
              ? "Podrás cambiar de uno a otro cuando quieras."
              : "El horario de este dispositivo se borrará."}
        </p>
        <Problem>{problem}</Problem>
        <Button type="submit" disabled={busy} className="h-11 w-full">
          {busy ? "Guardando…" : use === "account" && !keep ? "Usar este y borrar el otro" : "Usar este horario"}
        </Button>
      </form>
    </Modal>
  )
}
