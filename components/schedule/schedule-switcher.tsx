"use client"

import { ChevronDown, CloudOff, Pencil, Plus, UserRound } from "lucide-react"
import { useState } from "react"

import { DEFAULT_NAME, MAX_SCHEDULES, type SyncState } from "@/lib/account/schedule-sync"
import { cn } from "@/lib/utils"
import { MenuChoice, MenuItem, MenuNote, MenuSeparator, PopoverMenu } from "./popover-menu"

const NOTE = {
  loading: "Conectando con tu cuenta…",
  saving: "Guardando en tu cuenta…",
  saved: "Guardado en tu cuenta.",
  offline: "Sin conexión con tu cuenta. Tus cambios están en este dispositivo y se guardarán después.",
  choose: "",
}

function SwitcherButton({
  name,
  open,
  offline = false,
  ...props
}: { name: string; open: boolean; offline?: boolean } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      aria-label={`Horario: ${name}${offline ? ". Sin guardar en tu cuenta" : ""}`}
      className="flex h-11 max-w-full items-center gap-1 rounded-md text-[15px] font-semibold tracking-tight focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring roomy:h-6 roomy:focus-visible:outline-offset-2 roomy:pr-1 roomy:hover:bg-white/[0.07]"
    >
      <span className="truncate">{name}</span>
      <ChevronDown
        aria-hidden
        className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200", open && "rotate-180")}
      />
      {offline ? <CloudOff aria-hidden className="size-4 shrink-0 text-destructive" /> : null}
    </button>
  )
}

/** Same place without a session: there is one schedule, and this says how to have more. */
export function SignedOutSwitcher({ onSignIn, onSignUp }: { onSignIn: () => void; onSignUp: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <PopoverMenu
      open={open}
      onOpenChange={setOpen}
      label="Mis horarios"
      align="left"
      className="min-w-0"
      trigger={(props) => <SwitcherButton {...props} name={DEFAULT_NAME} open={open} />}
    >
      <MenuNote>Con una cuenta puedes tener varios horarios, ponerles nombre y verlos en todos tus dispositivos.</MenuNote>
      <MenuSeparator />
      <MenuItem icon={UserRound} label="Entrar" onSelect={onSignIn} />
      <MenuItem icon={Plus} label="Crear cuenta" onSelect={onSignUp} />
    </PopoverMenu>
  )
}

interface ScheduleSwitcherProps {
  state: SyncState
  onSelect: (id: string) => void
  onNew: () => void
  onManage: () => void
  className?: string
}

/** Name of the schedule on screen, which opens the list of the others in the account. */
export function ScheduleSwitcher({ state, onSelect, onNew, onManage, className }: ScheduleSwitcherProps) {
  const [open, setOpen] = useState(false)
  const active = state.schedules.find((schedule) => schedule.id === state.activeId)
  if (!active) return null
  const offline = state.status === "offline"

  return (
    <PopoverMenu
      open={open}
      onOpenChange={setOpen}
      label="Mis horarios"
      align="left"
      className={cn("min-w-0", className)}
      trigger={(props) => (
        <SwitcherButton
          {...props}
          name={active.name}
          open={open}
          offline={offline}
        />
      )}
    >
      {state.schedules.map((schedule) => (
        <MenuChoice
          key={schedule.id}
          kind="radio"
          label={schedule.name}
          checked={schedule.id === active.id}
          onSelect={() => schedule.id !== active.id && onSelect(schedule.id)}
        />
      ))}
      <MenuSeparator />
      {state.schedules.length < MAX_SCHEDULES ? <MenuItem icon={Plus} label="Nuevo horario" onSelect={onNew} /> : null}
      <MenuItem icon={Pencil} label="Editar mis horarios" onSelect={onManage} />
      <MenuSeparator />
      <MenuNote>{NOTE[state.status]}</MenuNote>
    </PopoverMenu>
  )
}
