"use client"

import { CalendarPlus, Eye, EyeOff, History, Plus, X } from "lucide-react"
import { useState } from "react"

import { Modal } from "@/components/schedule/modal"
import { countCourses } from "@/components/schedule/schedules-dialog"
import { Button } from "@/components/ui/button"
import type { SavedSchedule } from "@/lib/account/schedule-changes"
import { cn } from "@/lib/utils"
import { resolveColor } from "@/lib/schedule/colors"
import { MAX_PEOPLE, type Person } from "@/lib/schedule/compare"
import { pastEntries, type HistoryEntry } from "@/lib/schedule/history"

export interface AddLinkResult {
  ok: boolean
  message: string
}

interface CompareDialogProps {
  open: boolean
  onClose: () => void
  people: Person[]
  /** Everyone compared before; the ones in the comparison right now are left out of the list. */
  history: HistoryEntry[]
  onAddLink: (text: string) => Promise<AddLinkResult>
  onRename: (id: string, name: string) => void
  onToggle: (id: string) => void
  onRemove: (id: string) => void
  onRestoreFromHistory: (entry: HistoryEntry) => AddLinkResult
  onForgetHistory: (sourceId: string) => void
  onClearHistory: () => void
  /** The other schedules of the account that are not in the comparison yet. */
  savedSchedules: SavedSchedule[]
  onAddSaved: (schedule: SavedSchedule) => AddLinkResult
  /** Saves a copy among the schedules of the account; missing without one. */
  onSave?: (person: Person) => Promise<AddLinkResult>
}

/** Add, show/hide, rename and remove the schedules being compared. */
export function CompareDialog({
  open,
  onClose,
  people,
  history,
  onAddLink,
  onRename,
  onToggle,
  onRemove,
  onRestoreFromHistory,
  onForgetHistory,
  onClearHistory,
  savedSchedules,
  onAddSaved,
  onSave,
}: CompareDialogProps) {
  const [link, setLink] = useState("")
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<AddLinkResult | null>(null)
  const full = people.length >= MAX_PEOPLE
  const past = pastEntries(history, people)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!link.trim() || busy) return
    setBusy(true)
    setResult(null)
    const outcome = await onAddLink(link)
    setResult(outcome)
    if (outcome.ok) setLink("")
    setBusy(false)
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Comparar horarios"
      description="Ve tu horario junto a otros, de más personas o tuyos, y encuentra las horas libres en común."
    >
      <div className="grid gap-5">
        <form onSubmit={submit} className="grid gap-2" noValidate>
          <label htmlFor="compare-link" className="text-xs text-muted-foreground">
            Enlace de un horario compartido
          </label>
          <div className="flex gap-2">
            <input
              id="compare-link"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="Pega aquí el enlace"
              autoComplete="off"
              disabled={full}
              className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:opacity-50"
            />
            <Button type="submit" disabled={busy || full || !link.trim()} className="h-9 px-3.5">
              <Plus className="size-4" />
              {busy ? "Buscando…" : "Agregar"}
            </Button>
          </div>
          {full ? (
            <p className="text-xs text-muted-foreground">
              Puedes comparar hasta {MAX_PEOPLE} horarios a la vez. Quita uno para agregar otro.
            </p>
          ) : null}
          {result ? (
            <p
              role="status"
              className={cn("text-[13px] font-medium", result.ok ? "text-sky" : "text-destructive")}
            >
              {result.message}
            </p>
          ) : null}
        </form>

        <section aria-label="Horarios agregados" className="grid gap-2">
          {people.length === 0 ? (
            <p className="rounded-lg border border-dashed border-input px-4 py-5 text-center text-[13px] text-muted-foreground text-pretty">
              Aún no comparas ningún horario. Pide a alguien que use <strong className="font-medium text-foreground">Compartir</strong> y
              pega aquí su enlace{savedSchedules.length > 0 ? ", o elige uno de tus horarios guardados" : ""}.
            </p>
          ) : (
            <ul className="grid gap-1.5">
              {people.map((person) => (
                <PersonRow
                  key={person.id}
                  person={person}
                  onRename={onRename}
                  onToggle={onToggle}
                  onRemove={onRemove}
                  onSave={onSave && (async (item) => setResult(await onSave(item)))}
                />
              ))}
            </ul>
          )}
        </section>

        {savedSchedules.length > 0 ? (
          <section aria-labelledby="compare-saved" className="grid gap-2">
            <h3 id="compare-saved" className="text-xs font-semibold text-muted-foreground">
              Mis horarios guardados
            </h3>
            <ul className="grid gap-1.5">
              {savedSchedules.map((schedule) => (
                <li
                  key={schedule.id}
                  className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-2"
                >
                  <div className="min-w-0 flex-1 px-1.5">
                    <p className="truncate text-[13px] font-medium">{schedule.name}</p>
                    <p className="text-xs text-muted-foreground">{countCourses(schedule.courses)}</p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => setResult(onAddSaved(schedule))}
                    disabled={full}
                    aria-label={`Comparar con ${schedule.name}`}
                    className="h-9 px-3 text-[13px]"
                  >
                    <Plus className="size-4" />
                    Comparar
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {past.length > 0 ? (
          <section aria-labelledby="compare-history" className="grid gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3
                id="compare-history"
                className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"
              >
                <History className="size-3.5" aria-hidden />
                Comparados antes
              </h3>
              <Button
                variant="ghost"
                onClick={onClearHistory}
                className="h-8 px-2 text-xs text-muted-foreground hover:text-destructive"
              >
                Borrar historial
              </Button>
            </div>
            <ul className="grid gap-1.5">
              {past.map((entry) => (
                <HistoryRow
                  key={entry.sourceId}
                  entry={entry}
                  full={full}
                  onRestore={(item) => setResult(onRestoreFromHistory(item))}
                  onForget={onForgetHistory}
                />
              ))}
            </ul>
          </section>
        ) : null}

        <p className="text-xs text-muted-foreground text-pretty">
          Esta comparación se guarda solo en este dispositivo. Los de otras personas son una copia del
          momento en que se compartieron.
        </p>
      </div>
    </Modal>
  )
}

function PersonRow({
  person,
  onRename,
  onToggle,
  onRemove,
  onSave,
}: {
  person: Person
  onRename: (id: string, name: string) => void
  onToggle: (id: string) => void
  onRemove: (id: string) => void
  onSave?: (person: Person) => Promise<void>
}) {
  const [saving, setSaving] = useState(false)
  const color = resolveColor(person.colorId).hex
  const blocks = person.courses.reduce((sum, course) => sum + course.days.length, 0)

  return (
    <li
      className={cn(
        "flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-2",
        !person.visible && "opacity-60",
      )}
    >
      <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      <div className="min-w-0 flex-1">
        {person.scheduleId ? (
          // Renamed from «Mis horarios», like the schedule itself.
          <p className="flex h-7 items-center px-1.5 text-[13px] font-medium">
            <span className="truncate">{person.name}</span>
          </p>
        ) : (
        <input
          key={person.name}
          defaultValue={person.name}
          maxLength={40}
          aria-label={`Nombre de ${person.name}`}
          onBlur={(event) => {
            const next = event.target.value.trim()
            if (next && next !== person.name) onRename(person.id, next)
            else event.target.value = person.name
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur()
          }}
          className="h-7 w-full rounded border border-transparent bg-transparent px-1.5 text-[13px] font-medium text-foreground hover:border-input focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25"
        />
        )}
        <p className="px-1.5 text-xs text-muted-foreground">
          {person.courses.length} {person.courses.length === 1 ? "ramo" : "ramos"} · {blocks}{" "}
          {blocks === 1 ? "bloque" : "bloques"}
        </p>
      </div>
      {onSave && !person.scheduleId ? (
        <Button
          variant="ghost"
          size="icon"
          disabled={saving}
          onClick={async () => {
            setSaving(true)
            await onSave(person)
            setSaving(false)
          }}
          aria-label={`Guardar «${person.name}» en mis horarios`}
          title="Guardar en mis horarios"
        >
          <CalendarPlus className="size-4" />
        </Button>
      ) : null}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => onToggle(person.id)}
        aria-pressed={person.visible}
        aria-label={person.visible ? `Ocultar a ${person.name}` : `Mostrar a ${person.name}`}
        title={person.visible ? "Ocultar" : "Mostrar"}
      >
        {person.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => onRemove(person.id)}
        aria-label={`Quitar a ${person.name}`}
        title="Quitar"
      >
        <X className="size-4" />
      </Button>
    </li>
  )
}

const DATE_FORMAT = new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "short", year: "numeric" })

function HistoryRow({
  entry,
  full,
  onRestore,
  onForget,
}: {
  entry: HistoryEntry
  full: boolean
  onRestore: (entry: HistoryEntry) => void
  onForget: (sourceId: string) => void
}) {
  return (
    <li className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-2">
      <div className="min-w-0 flex-1 px-1.5">
        <p className="truncate text-[13px] font-medium">{entry.name}</p>
        <p className="text-xs text-muted-foreground">
          {entry.courses.length} {entry.courses.length === 1 ? "ramo" : "ramos"} · agregado el{" "}
          {DATE_FORMAT.format(entry.savedAt)}
        </p>
      </div>
      <Button
        variant="outline"
        onClick={() => onRestore(entry)}
        disabled={full}
        aria-label={`Volver a comparar a ${entry.name}`}
        className="h-9 px-3 text-[13px]"
      >
        <Plus className="size-4" />
        Agregar
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => onForget(entry.sourceId)}
        aria-label={`Borrar a ${entry.name} del historial`}
        title="Borrar del historial"
      >
        <X className="size-4" />
      </Button>
    </li>
  )
}
