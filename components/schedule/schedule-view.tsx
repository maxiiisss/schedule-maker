"use client"

import {
  CalendarPlus,
  ChevronDown,
  FileJson,
  ImageDown,
  Plus,
  Save,
  Share2,
  Trash2,
  Upload,
  UserRound,
  Users,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import { CompareBar } from "@/components/compare/compare-bar"
import { CompareDialog, type AddLinkResult } from "@/components/compare/compare-dialog"
import { SharePanel } from "@/components/share/share-panel"
import { Button } from "@/components/ui/button"
import { useAccount } from "@/hooks/use-account"
import { useAccountSchedules, withCurrent } from "@/hooks/use-account-schedules"
import { useNow } from "@/hooks/use-now"
import { useHistory } from "@/hooks/use-history"
import { usePeople } from "@/hooks/use-people"
import { useSchedule } from "@/hooks/use-schedule"
import { useViewState } from "@/hooks/use-view-state"
import type { SavedSchedule } from "@/lib/account/schedule-changes"
import { leavePending, takePending } from "@/lib/account/pending-schedule"
import { cn } from "@/lib/utils"
import { bestFreeSlot, buildComparison, commonFreeSlots, MAX_PEOPLE, OWN_LABEL } from "@/lib/schedule/compare"
import { followSchedules } from "@/lib/schedule/people"
import type { HistoryEntry } from "@/lib/schedule/history"
import { DAY_BY_ID } from "@/lib/schedule/constants"
import { getCourseGroups } from "@/lib/schedule/courses"
import { dayIdFromDate, hasWeekendCourses, weekViewDays } from "@/lib/schedule/days"
import { FLASH_STORAGE_KEY } from "@/lib/schedule/storage-keys"
import type { Course, CourseDraft, DayId } from "@/lib/schedule/types"
import { fetchShared, parseShareId } from "@/lib/share/client"
import { ACCOUNTS_ENABLED } from "@/lib/supabase/config"
import { CourseDialog } from "./course-dialog"
import { DayTabs } from "./day-tabs"
import { Modal } from "./modal"
import { MenuIcon } from "./menu-icon"
import { MenuChoice, MenuItem, MenuSeparator, PopoverMenu } from "./popover-menu"
import { ScheduleGrid, type NowMarker } from "./schedule-grid"
import { SwipeDays } from "./swipe-days"
import { CourseChips, Logo, ScheduleSidebar } from "./schedule-sidebar"
import { ScheduleSwitcher, SignedOutSwitcher } from "./schedule-switcher"
import { ChooseScheduleDialog, ManageSchedulesDialog, NewScheduleDialog, PROBLEM } from "./schedules-dialog"
import { Segmented } from "./segmented"
import { SkipLink } from "./skip-link"
import { Toast } from "./toast"

interface DialogState {
  open: boolean
  mode: "create" | "edit"
  editingId: string | null
  session: number
}

interface ToastAction {
  label: string
  run: () => void
}

/** Celeste outline for the actions that involve other people, so they stand apart from Exportar. */
const SOCIAL_BUTTON =
  "h-9 border-sky/40 bg-sky/10 px-2.5 text-sky hover:bg-sky/20 hover:text-sky aria-expanded:bg-sky/20 sm:px-3"

const CLOSED: DialogState = { open: false, mode: "create", editingId: null, session: 0 }

/** Top-level client orchestrator for the schedule maker. */
export function ScheduleView() {
  const {
    courses,
    ready,
    nextColor,
    addCourses,
    updateCourse,
    removeCourse,
    clearAll,
    restoreCourses,
  } = useSchedule()
  const [dialog, setDialog] = useState<DialogState>(CLOSED)
  const [saveOpen, setSaveOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)
  // Phone header menus: only one can be open at a time.
  const [phoneMenu, setPhoneMenu] = useState<"view" | "menu" | null>(null)
  const [showFree, setShowFree] = useState(true)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const [toast, setToast] = useState<{ message: string; action?: ToastAction } | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)
  const gridRef = useRef<HTMLDivElement>(null)
  const importInputRef = useRef<HTMLInputElement>(null)

  const {
    mode,
    setMode,
    includeWeekend,
    setIncludeWeekend,
    selectedDay,
    setSelectedDay,
    ready: viewReady,
  } = useViewState()
  const nowDate = useNow()
  const router = useRouter()
  const accountEmail = useAccount()
  const account = ACCOUNTS_ENABLED
    ? accountEmail
      ? { label: "Mi cuenta", href: "/account" }
      : { label: "Entrar", href: "/login" }
    : null
  const saved = useAccountSchedules(ready && Boolean(accountEmail), courses, restoreCourses)
  const [schedulesDialog, setSchedulesDialog] = useState<"new" | "manage" | null>(null)
  const mustChoose = saved?.state.status === "choose"
  const [choiceClosed, setChoiceClosed] = useState(false)
  const {
    people: comparedPeople,
    ready: peopleReady,
    add: addPerson,
    rename: renamePerson,
    toggle: togglePerson,
    setAllVisible,
    remove: removePerson,
    restore: restorePeople,
  } = usePeople()
  const { history, forget: forgetHistory, clear: clearHistory } = useHistory()

  const showToast = useCallback((message: string, undo?: () => void, label = "Deshacer") => {
    window.clearTimeout(toastTimer.current)
    setToast({ message, action: undo && { label, run: undo } })
    toastTimer.current = window.setTimeout(() => setToast(null), undo ? 6000 : 2600)
  }, [])
  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  // On phones the notice would cover the dialog that has just opened. One with an action stays.
  useEffect(() => {
    if (mustChoose || schedulesDialog || compareOpen) setToast((current) => (current?.action ? current : null))
  }, [mustChoose, schedulesDialog, compareOpen])

  const openSchedule = async (id: string) => {
    if (!saved) return
    const name = saved.state.schedules.find((schedule) => schedule.id === id)?.name
    const result = await saved.sync.select(id)
    setFocusKey(null)
    // The notice also replaces any pending «Deshacer», which belonged to the other schedule.
    showToast(result === "ok" ? `Estás viendo «${name}».` : "No se pudo cambiar de horario. Revisa tu conexión.")
  }
  /** Saves a copy of someone's schedule among the ones of the account. */
  const saveCopy = async (name: string, copied: Course[]) => {
    if (!saved) return null
    const { result, id } = await saved.sync.add(name, copied)
    return { result, id }
  }

  // Someone chose to save a shared schedule before getting here, perhaps before signing in.
  const accountReady = saved?.state.status === "saved"
  useEffect(() => {
    if (!accountReady) return
    const pending = takePending()
    if (!pending) return
    void saveCopy(pending.name, pending.courses).then((done) => {
      if (done?.result === "ok" && done.id) {
        const id = done.id
        showToast(`«${pending.name}» quedó en tus horarios.`, () => void openSchedule(id), "Ver")
      } else if (done?.result === "limit") {
        showToast(PROBLEM.limit)
      } else {
        leavePending(pending)
        showToast(`No se pudo guardar «${pending.name}». Se intentará de nuevo.`)
      }
    })
    // Only when the account becomes ready: the functions change on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountReady])

  const active = saved?.state.schedules.find((schedule) => schedule.id === saved.state.activeId)
  const switcher = saved && active ? (
    <ScheduleSwitcher
      state={saved.state}
      onSelect={(id) => void openSchedule(id)}
      onNew={() => setSchedulesDialog("new")}
      onManage={() => setSchedulesDialog("manage")}
    />
  ) : mustChoose ? (
    <button
      type="button"
      onClick={() => setChoiceClosed(false)}
      className="flex h-11 max-w-full items-center rounded-md text-[15px] font-semibold tracking-tight text-sky focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring roomy:h-6"
    >
      <span className="truncate">Elegir horario</span>
    </button>
  ) : ACCOUNTS_ENABLED && accountEmail === null ? (
    <SignedOutSwitcher onSignIn={() => router.push("/login")} onSignUp={() => router.push("/signup")} />
  ) : null

  // An import from a shared page leaves a one-shot message for this page.
  useEffect(() => {
    try {
      const flash = window.sessionStorage.getItem(FLASH_STORAGE_KEY)
      if (!flash) return
      window.sessionStorage.removeItem(FLASH_STORAGE_KEY)
      showToast(flash)
    } catch {
      // storage unavailable: skip the message
    }
  }, [showToast])

  const savedSchedules = saved?.state.schedules
  useEffect(() => {
    if (!accountReady || !savedSchedules) return
    const next = followSchedules(comparedPeople, savedSchedules)
    if (next !== comparedPeople) restorePeople(next)
  }, [accountReady, savedSchedules, comparedPeople, restorePeople])
  // The schedule on screen is never compared with itself.
  const activeId = active?.id
  const people = useMemo(
    () => comparedPeople.filter((person) => !person.scheduleId || person.scheduleId !== activeId),
    [comparedPeople, activeId],
  )
  // «Yo» would not tell apart two schedules of the same person.
  const ownLabel = active && people.some((person) => person.scheduleId) ? active.name : OWN_LABEL

  // With people to compare, the grid shows everyone's blocks, colored by person.
  const visiblePeople = useMemo(() => people.filter((person) => person.visible), [people])
  const comparing = visiblePeople.length > 0
  // Three or more schedules side by side leave each block about 55 px wide in the week view,
  // too narrow to read. Going from fewer to that many switches to the day view, once; the
  // person can undo it or pick Semana again. Loading a page that already compares does nothing.
  const previousVisible = useRef<number | null>(null)
  useEffect(() => {
    if (!peopleReady || !viewReady) return
    const count = visiblePeople.length
    const before = previousVisible.current
    previousVisible.current = count
    if (before !== null && before < 2 && count >= 2 && mode === "week") {
      setMode("day")
      showToast("Vista Día: con varios horarios se lee mejor.", () => setMode("week"))
    }
  }, [peopleReady, viewReady, visiblePeople.length, mode, setMode, showToast])

  const gridCourses = useMemo(
    () => (comparing ? buildComparison(courses, people, ownLabel) : courses),
    [comparing, courses, people, ownLabel],
  )

  const days = useMemo(
    () => (mode === "day" ? [DAY_BY_ID[selectedDay]] : weekViewDays(gridCourses, includeWeekend)),
    [mode, selectedDay, gridCourses, includeWeekend],
  )
  const busyDays = useMemo(() => new Set<DayId>(gridCourses.flatMap((course) => course.days)), [gridCourses])
  // Only days where someone has class: a day nobody uses is trivially free.
  const freeSlots = useMemo(
    () =>
      comparing && showFree
        ? commonFreeSlots(
            [courses, ...visiblePeople.map((person) => person.courses)],
            days.map((day) => day.id).filter((id) => busyDays.has(id)),
          )
        : undefined,
    [comparing, showFree, courses, visiblePeople, days, busyDays],
  )
  const now = useMemo<NowMarker | null>(
    () =>
      nowDate
        ? {
            dayId: dayIdFromDate(nowDate),
            minutes: nowDate.getHours() * 60 + nowDate.getMinutes(),
            date: nowDate.getDate(),
          }
        : null,
    [nowDate],
  )

  const editingCourse = useMemo(
    () => courses.find((course) => course.id === dialog.editingId) ?? null,
    [courses, dialog.editingId],
  )

  const courseGroups = useMemo(() => getCourseGroups(courses), [courses])

  const initialDraft = useMemo<CourseDraft>(() => {
    if (editingCourse) {
      const { title, room, start, end, days, colorId } = editingCourse
      return { title, room, start, end, days, colorId }
    }
    return {
      title: "",
      room: "",
      start: "08:00",
      end: "09:30",
      days: [],
      colorId: nextColor,
    }
  }, [editingCourse, nextColor])

  const openCreate = () =>
    setDialog((prev) => ({
      open: true,
      mode: "create",
      editingId: null,
      session: prev.session + 1,
    }))

  const openEdit = (course: Course) =>
    setDialog((prev) => ({
      open: true,
      mode: "edit",
      editingId: course.id,
      session: prev.session + 1,
    }))

  const close = () => setDialog((prev) => ({ ...prev, open: false }))

  const handleSubmit = (drafts: CourseDraft[]) => {
    const [first] = drafts
    const result =
      dialog.mode === "edit" && dialog.editingId
        ? updateCourse(dialog.editingId, first)
        : addCourses(drafts)
    if (result.ok) {
      close()
      const count = drafts.length
      const isNewSlot =
        dialog.mode === "create" &&
        courseGroups.some((group) => group.key === first.title.trim().toLowerCase())
      if (dialog.mode === "edit") showToast("Cambios guardados.")
      else if (isNewSlot)
        showToast(
          count === 1
            ? `Horario agregado a «${first.title.trim()}».`
            : `${count} horarios agregados a «${first.title.trim()}».`,
        )
      else showToast(count === 1 ? "Ramo agregado." : `Ramo agregado con ${count} horarios.`)
    }
    return result
  }

  const handleDelete = (id: string) => {
    const course = courses.find((item) => item.id === id)
    if (!course) return
    const snapshot = courses
    removeCourse(id)
    showToast(`«${course.title}» eliminado.`, () => restoreCourses(snapshot))
  }

  const handleClear = () => {
    const snapshot = courses
    clearAll()
    setFocusKey(null)
    showToast("Horario limpiado.", () => restoreCourses(snapshot))
  }

  // Export current schedule as a JSON file for downloading / backup.
  const handleExport = () => {
    try {
      const data = JSON.stringify(courses, null, 2)
      const blob = new Blob([data], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'horario.json'
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (e) {
      // ignore
    }
  }

  const handleCapture = async () => {
    if (!gridRef.current) return
    try {
      const { toPng } = await import("html-to-image")
      const dataUrl = await toPng(gridRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#26262b",
      })
      const a = document.createElement("a")
      a.href = dataUrl
      a.download = "horario.png"
      a.click()
      setSaveMessage("Captura descargada.")
    } catch {
      setSaveMessage("No se pudo generar la captura.")
    }
  }

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return

    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (!Array.isArray(parsed) || !parsed.every(isCourse)) throw new Error("invalid")
      restoreCourses(parsed)
      setSaveMessage("Horario restaurado correctamente.")
    } catch {
      setSaveMessage("El archivo no contiene un horario válido.")
    }
  }

  const addFromLink = async (text: string): Promise<AddLinkResult> => {
    const id = parseShareId(text)
    if (!id) {
      return {
        ok: false,
        message: "Ese no parece un enlace de Sin Topes. Pega el enlace completo que te enviaron.",
      }
    }

    const shared = await fetchShared(id)
    if (!shared.ok) {
      return {
        ok: false,
        message:
          shared.reason === "not-found"
            ? "Ese enlace no existe o ya no está disponible. Pide uno nuevo."
            : shared.reason === "rate-limited"
              ? "Hiciste demasiados intentos. Espera un minuto y vuelve a probar."
              : "No se pudo traer el horario. Revisa tu conexión y vuelve a intentarlo.",
      }
    }

    const added = addPerson({ name: shared.name, courses: shared.courses, sourceId: id })
    if (!added.ok) {
      return {
        ok: false,
        message:
          added.reason === "duplicate"
            ? "Ya agregaste este horario."
            : `Puedes comparar hasta ${MAX_PEOPLE} horarios a la vez. Quita uno para agregar otro.`,
      }
    }
    return { ok: true, message: `Se agregó «${added.person.name}». Puedes cambiarle el nombre abajo.` }
  }

  const restoreFromHistory = (entry: HistoryEntry): AddLinkResult => {
    const added = addPerson({ name: entry.name, courses: entry.courses, sourceId: entry.sourceId })
    if (!added.ok) {
      return {
        ok: false,
        message:
          added.reason === "duplicate"
            ? "Ya agregaste este horario."
            : `Puedes comparar hasta ${MAX_PEOPLE} horarios a la vez. Quita uno para agregar otro.`,
      }
    }
    return { ok: true, message: `Se agregó «${added.person.name}» desde el historial.` }
  }

  const mine = useMemo(
    () =>
      active && saved
        ? withCurrent(saved.state, courses).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        : [],
    [active, saved, courses],
  )

  const chooseMine = async (schedule: SavedSchedule, compared: boolean): Promise<AddLinkResult | null> => {
    const entry = comparedPeople.find((person) => person.scheduleId === schedule.id)
    if (compared) {
      if (entry) {
        if (!entry.visible) togglePerson(entry.id)
        return null
      }
      const added = addPerson({ name: schedule.name, courses: schedule.courses, scheduleId: schedule.id })
      return added.ok
        ? null
        : { ok: false, message: `Puedes comparar hasta ${MAX_PEOPLE} horarios a la vez. Quita uno para agregar otro.` }
    }
    if (schedule.id !== activeId) {
      if (entry) removePerson(entry.id)
      return null
    }
    // Leaving out the one on screen opens another of the chosen ones in its place.
    const next = mine.find(({ id }) => people.some((person) => person.scheduleId === id && person.visible))
    if (!next || !saved) return null
    if ((await saved.sync.select(next.id)) !== "ok") return { ok: false, message: PROBLEM.offline }
    setFocusKey(null)
    // A pending «Deshacer» belonged to the other schedule.
    setToast(null)
    restorePeople(comparedPeople.filter(({ scheduleId }) => scheduleId !== schedule.id && scheduleId !== next.id))
    return null
  }

  const handleRemovePerson = (id: string) => {
    const person = people.find((item) => item.id === id)
    if (!person) return
    const snapshot = comparedPeople
    removePerson(id)
    showToast(`«${person.name}» quitado de la comparación.`, () => restorePeople(snapshot))
  }

  // A course on Saturday or Sunday keeps the weekend visible.
  const weekendLocked = hasWeekendCourses(gridCourses)
  const todayId = now?.dayId ?? null

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <SkipLink target="horario" />
      <h1 className="sr-only">Sin Topes: tu horario semanal</h1>
      <ScheduleSidebar groups={courseGroups} focusKey={focusKey} onFocus={setFocusKey} />

      <div className="flex min-w-0 flex-col">
        {/* Phones: one 44 px row so the grid gets the screen. */}
        <div className="sticky top-0 z-30 flex h-11 items-center justify-between border-b border-border bg-sidebar/80 pl-3 pr-1 backdrop-blur-xl backdrop-saturate-150 roomy:hidden">
          <div className="flex min-w-0 items-center gap-2">
            <Logo className="size-7" />
            {switcher ?? <span className="truncate text-[15px] font-semibold tracking-tight">Sin Topes</span>}
          </div>

          <div className="flex shrink-0 items-center">
            <PopoverMenu
              open={phoneMenu === "view"}
              onOpenChange={(open) => setPhoneMenu(open ? "view" : null)}
              label="Vista"
              trigger={(props) => (
                <button
                  type="button"
                  {...props}
                  aria-label={`Vista: ${mode === "week" ? "Semana" : "Día"}`}
                  className="group flex h-11 items-center px-1 focus-visible:outline-none"
                >
                  <span className="inline-flex h-8 items-center gap-1 rounded-full bg-muted pl-3 pr-2 text-[13px] font-medium group-focus-visible:outline-2 group-focus-visible:outline-ring">
                    {mode === "week" ? "Semana" : "Día"}
                    <ChevronDown
                      className={cn(
                        "size-4 text-muted-foreground transition-transform duration-200",
                        props["aria-expanded"] && "rotate-180",
                      )}
                      aria-hidden
                    />
                  </span>
                </button>
              )}
            >
              <MenuChoice kind="radio" label="Día" checked={mode === "day"} onSelect={() => setMode("day")} />
              <MenuChoice kind="radio" label="Semana" checked={mode === "week"} onSelect={() => setMode("week")} />
              {mode === "week" ? (
                <>
                  <MenuSeparator />
                  <MenuChoice
                    kind="checkbox"
                    label="Incluir fin de semana"
                    checked={includeWeekend || weekendLocked}
                    disabled={weekendLocked}
                    onSelect={() => setIncludeWeekend(!includeWeekend)}
                  />
                </>
              ) : null}
            </PopoverMenu>

            <PopoverMenu
              open={phoneMenu === "menu"}
              onOpenChange={(open) => setPhoneMenu(open ? "menu" : null)}
              label="Menú"
              trigger={(props) => (
                <button
                  type="button"
                  {...props}
                  aria-label="Menú"
                  className="grid size-11 place-items-center rounded-lg text-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring"
                >
                  <MenuIcon open={props["aria-expanded"]} />
                </button>
              )}
            >
              <MenuItem
                icon={Users}
                tone="sky"
                label="Comparar"
                badge={visiblePeople.length}
                onSelect={() => setCompareOpen(true)}
              />
              <MenuItem icon={Share2} tone="sky" label="Compartir" onSelect={() => setShareOpen(true)} />
              <MenuItem
                icon={Save}
                label="Exportar"
                onSelect={() => {
                  setSaveMessage(null)
                  setSaveOpen(true)
                }}
              />
              {account ? (
                <MenuItem icon={UserRound} label={account.label} onSelect={() => router.push(account.href)} />
              ) : null}
              {courses.length > 0 ? (
                <>
                  <MenuSeparator />
                  <MenuItem icon={Trash2} tone="destructive" label="Limpiar horario" onSelect={handleClear} />
                </>
              ) : null}
            </PopoverMenu>
          </div>
        </div>

        <header className="sticky top-0 z-30 hidden border-b border-border bg-sidebar/80 px-3 py-3 backdrop-blur-xl backdrop-saturate-150 roomy:block roomy:px-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5 2xl:flex-nowrap">
            <div className="order-1 flex min-w-0 flex-1 items-center gap-2.5">
              <Logo className="lg:hidden" />
              <div className="hidden min-w-0 min-[480px]:block">
                {switcher ?? (
                  <p className="truncate text-[15px] font-semibold leading-tight tracking-tight">
                    <span className="lg:hidden">Sin Topes</span>
                    <span className="hidden lg:inline">Mi horario</span>
                  </p>
                )}
                <p className="truncate text-xs text-muted-foreground">
                  {courseGroups.length === 0
                    ? "Organiza tus ramos en una semana."
                    : `${courseGroups.length} ${courseGroups.length === 1 ? "ramo" : "ramos"} · ${courses.length} ${courses.length === 1 ? "bloque" : "bloques"}`}
                </p>
              </div>
            </div>

            <div className="order-3 flex w-full flex-wrap items-center gap-2 2xl:order-2 2xl:w-auto">
              <Segmented
                label="Vista"
                value={mode}
                onChange={setMode}
                options={[
                  { value: "day", label: "Día" },
                  { value: "week", label: "Semana" },
                ]}
              />
              {mode === "week" ? (
                <Segmented
                  label="Días de la semana"
                  value={includeWeekend || weekendLocked ? "full" : "work"}
                  onChange={(value) => setIncludeWeekend(value === "full")}
                  options={[
                    { value: "work", label: "Lun a Vie", disabled: weekendLocked, disabledReason: "Hay ramos en fin de semana" },
                    { value: "full", label: "Lun a Dom" },
                  ]}
                />
              ) : null}
            </div>

            {/* Actions in tiers: quiet (clear), neutral (save), celeste (compare/share), solid (add). */}
            <div className="order-2 flex items-center gap-1.5 2xl:order-3">
              {courses.length > 0 ? (
                <Button
                  variant="ghost"
                  onClick={handleClear}
                  aria-label="Limpiar horario"
                  title="Limpiar"
                  className="h-9 px-2.5 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                  {/* Only where there is room: the space goes to the name of the schedule. */}
                  <span className="hidden xl:inline">Limpiar</span>
                </Button>
              ) : null}
              <Button
                variant="outline"
                aria-label="Exportar horario"
                title="Exportar o respaldar"
                onClick={() => {
                  setSaveMessage(null)
                  setSaveOpen(true)
                }}
                className="h-9 px-2.5 sm:px-3"
              >
                <Save className="size-4" />
                <span className="hidden lg:inline">Exportar</span>
              </Button>

              <span aria-hidden className="mx-0.5 h-5 w-px bg-border" />

              <Button
                variant="outline"
                aria-label={comparing ? `Comparar ${visiblePeople.length} activos` : "Comparar"}
                title="Ver tu horario junto al de otras personas"
                onClick={() => setCompareOpen(true)}
                className={SOCIAL_BUTTON}
              >
                <Users className="size-4" />
                <span className="hidden sm:inline">Comparar</span>
                {" "}
                {comparing ? (
                  <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-sky px-1 text-[11px] font-semibold text-[#06222e]">
                    {visiblePeople.length}
                  </span>
                ) : null}
              </Button>
              <Button
                variant="outline"
                aria-label="Compartir horario"
                title="Crear un enlace para enviar tu horario"
                onClick={() => setShareOpen(true)}
                className={SOCIAL_BUTTON}
              >
                <Share2 className="size-4" />
                <span className="hidden sm:inline">Compartir</span>
              </Button>

              <span aria-hidden className="mx-0.5 h-5 w-px bg-border" />

              <Button onClick={openCreate} className="h-9 px-3.5">
                <Plus className="size-4 transition-transform duration-200 group-hover/button:rotate-90" />
                <span className="sm:hidden">Agregar</span>
                <span className="hidden sm:inline">Agregar ramo</span>
              </Button>
              {account ? (
                <Link
                  href={account.href}
                  aria-label={account.label}
                  title={account.label}
                  className="flex h-9 min-w-9 items-center justify-center gap-2 rounded-md border border-input bg-secondary text-sm font-medium transition-[background-color,scale] duration-150 active:scale-[0.96] hover:bg-[#3a3a42] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <UserRound className={cn("size-4", !accountEmail && "lg:hidden")} aria-hidden />
                  {accountEmail ? null : <span className="hidden px-3 lg:inline">Entrar</span>}
                </Link>
              ) : null}
            </div>
          </div>
        </header>

        <CourseChips groups={courseGroups} focusKey={focusKey} onFocus={setFocusKey} />

        <div className="flex flex-col gap-3 px-3 py-3 pb-24 roomy:px-5 roomy:py-5 roomy:pb-5">
          {people.length > 0 ? (
            <CompareBar
              people={people}
              ownLabel={ownLabel}
              showFree={showFree}
              onShowFreeChange={setShowFree}
              bestSlot={freeSlots ? bestFreeSlot(freeSlots) : null}
              onTogglePerson={togglePerson}
              onHideAll={() => {
                setAllVisible(false)
                showToast("Viendo solo tu horario.", () => setAllVisible(true))
              }}
              onShowAll={() => setAllVisible(true)}
              onManage={() => setCompareOpen(true)}
            />
          ) : null}

          {!viewReady ? (
            // Phones switch to the day view once the saved preference is read. Keep the row's
            // space until then so the grid does not jump down.
            <div aria-hidden className="h-[50px] roomy:hidden" />
          ) : mode === "day" ? (
            <DayTabs selected={selectedDay} today={todayId} busy={busyDays} onSelect={setSelectedDay} />
          ) : null}

          <div id="horario" tabIndex={-1} className="relative outline-none">
            <SwipeDays day={selectedDay} onChange={setSelectedDay} enabled={mode === "day"}>
              <ScheduleGrid
                days={days}
                courses={gridCourses}
                freeSlots={freeSlots}
                crowded={comparing}
                focusKey={focusKey}
                now={now}
                onEditCourse={openEdit}
                onDeleteCourse={handleDelete}
                gridRef={gridRef}
              />
            </SwipeDays>
            {ready && courses.length === 0 ? (
              <div className="absolute inset-x-3 top-16 z-20 sm:inset-x-8">
                <EmptyState onAdd={openCreate} />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <CourseDialog
        open={dialog.open}
        mode={dialog.mode}
        formKey={`${dialog.mode}-${dialog.editingId ?? "new"}-${dialog.session}`}
        initialDraft={initialDraft}
        existingGroups={dialog.mode === "create" ? courseGroups : []}
        onClose={close}
        onSubmit={handleSubmit}
        onDelete={
          dialog.editingId
            ? () => {
                const id = dialog.editingId
                close()
                if (id) handleDelete(id)
              }
            : undefined
        }
      />

      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImport}
        className="hidden"
      />

      <Modal
        open={saveOpen}
        onClose={() => setSaveOpen(false)}
        title="Exportar horario"
        description="Descarga una copia de tu horario o restáurala desde un respaldo."
      >
        <div className="grid gap-2">
          <Button variant="outline" onClick={handleCapture} className="h-10 justify-start px-3.5">
            <ImageDown className="size-4" />
            Descargar captura PNG
          </Button>
          <Button variant="outline" onClick={handleExport} className="h-10 justify-start px-3.5">
            <FileJson className="size-4" />
            Descargar respaldo JSON
          </Button>
          <Button
            variant="outline"
            onClick={() => importInputRef.current?.click()}
            className="h-10 justify-start px-3.5"
          >
            <Upload className="size-4" />
            Restaurar desde un respaldo
          </Button>
          <p className="mt-2 text-[13px] text-muted-foreground text-pretty">
            {saved?.state.activeId
              ? "El horario se guarda automáticamente en tu cuenta y en este navegador."
              : "El horario se guarda automáticamente en este navegador y se recuperará al volver a abrir la página."}
          </p>
          {saveMessage ? (
            <p role="status" className="text-[13px] font-medium text-sky">
              {saveMessage}
            </p>
          ) : null}
        </div>
      </Modal>

      {saved ? (
        <>
          <NewScheduleDialog
            open={schedulesDialog === "new"}
            onClose={() => setSchedulesDialog(null)}
            sync={saved.sync}
            onCreated={(name) => {
              setFocusKey(null)
              showToast(`Horario «${name}» creado.`)
            }}
          />
          <ManageSchedulesDialog
            open={schedulesDialog === "manage"}
            onClose={() => setSchedulesDialog(null)}
            sync={saved.sync}
            schedules={withCurrent(saved.state, courses)}
            activeId={saved.state.activeId}
          />
          <ChooseScheduleDialog
            open={mustChoose && !choiceClosed}
            onClose={() => setChoiceClosed(true)}
            sync={saved.sync}
            schedules={saved.state.schedules}
            courses={courses}
            onChosen={showToast}
          />
        </>
      ) : null}

      <CompareDialog
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        people={people}
        history={history}
        onAddLink={addFromLink}
        onRename={renamePerson}
        onToggle={togglePerson}
        onRemove={handleRemovePerson}
        onRestoreFromHistory={restoreFromHistory}
        onForgetHistory={forgetHistory}
        onClearHistory={clearHistory}
        mine={mine}
        activeId={activeId}
        onChooseMine={chooseMine}
        onSave={
          active &&
          (async (person) => {
            const done = await saveCopy(person.name, person.courses)
            return done?.result === "ok"
              ? { ok: true, message: `«${person.name}» quedó en tus horarios. Ábrelo desde el nombre del horario, arriba.` }
              : { ok: false, message: PROBLEM[done?.result === "limit" ? "limit" : "offline"] }
          })
        }
      />

      <Modal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Compartir horario"
        description="Crea un enlace para enviar tu horario por WhatsApp u otra app."
      >
        <SharePanel courses={courses} schedule={active} />
      </Modal>

      <button
        type="button"
        aria-label="Agregar ramo"
        title="Agregar ramo"
        onClick={openCreate}
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-40 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_6px_20px_rgb(0_0_0/0.45)] transition-transform active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring roomy:hidden"
      >
        <Plus className="size-6" strokeWidth={2.25} aria-hidden />
      </button>

      <Toast
        message={toast?.message ?? null}
        actionLabel={toast?.action?.label}
        onAction={() => {
          const action = toast?.action
          window.clearTimeout(toastTimer.current)
          setToast(null)
          // Last: it can show a notice of its own.
          action?.run()
        }}
      />
    </div>
  )
}

function isCourse(value: unknown): value is Course {
  if (!value || typeof value !== "object") return false
  const course = value as Partial<Course>
  return (
    typeof course.id === "string" &&
    typeof course.title === "string" &&
    typeof course.room === "string" &&
    typeof course.start === "string" &&
    typeof course.end === "string" &&
    typeof course.colorId === "string" &&
    Array.isArray(course.days) &&
    course.days.every((day) => typeof day === "string")
  )
}

/** Friendly prompt shown when there are no courses yet. */
function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-input bg-background/95 px-6 py-8 text-center shadow-[0_12px_40px_rgb(0_0_0/0.35)]">
      <span className="flex size-11 items-center justify-center rounded-full bg-accent text-sky">
        <CalendarPlus className="size-5" />
      </span>
      <div className="space-y-1">
        <p className="text-[15px] font-semibold text-foreground">Tu horario está vacío</p>
        <p className="mx-auto max-w-[46ch] text-[13px] text-muted-foreground text-pretty">
          Agrega tu primer ramo para armar la semana. Si tienes clases el fin de semana, la grilla se
          amplía sola.
        </p>
      </div>
      <Button onClick={onAdd} className="mt-1 h-9 px-4">
        <Plus className="size-4" />
        Agregar ramo
      </Button>
    </div>
  )
}
