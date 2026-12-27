"use client"

import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

const linkClass =
  "inline-flex h-11 items-center gap-1.5 rounded-md text-sm font-medium text-foreground/85 transition-[color,background-color,scale] hover:text-foreground active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

const offersAccount = (path: string) => path === "/login" || path === "/signup"

/** In the corner of the pages where an account is offered: it says that it is optional. */
export function LeaveLink() {
  const path = usePathname()
  if (!offersAccount(path)) return null
  return (
    <Link
      href="/"
      className={cn(
        linkClass,
        "-mr-2 bg-background/80 px-3 hover:bg-secondary",
        // The sign-in form has its own button. On phones it can be below the fold, so this stays.
        path === "/login" && "mr-0 border border-input bg-secondary lg:hidden",
      )}
    >
      Seguir sin cuenta
    </Link>
  )
}

/** Above the title of the other pages, where the reading starts and away from the moving calendar. */
export function BackLink() {
  if (offersAccount(usePathname())) return null
  return (
    <Link href="/" className={cn(linkClass, "mb-2")}>
      <ArrowLeft className="size-4" aria-hidden />
      Volver a mi horario
    </Link>
  )
}
