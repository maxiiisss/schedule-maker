"use client"

import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

/** The way out of the account pages: where an account is offered, it says that it is optional. */
export function LeaveLink() {
  const path = usePathname()
  const offered = path === "/login" || path === "/signup"
  return (
    <Link
      href="/"
      className={cn(
        "-mr-2 inline-flex h-11 items-center gap-1.5 rounded-md bg-background/80 px-3 text-sm font-medium text-foreground/85 transition-[color,background-color,scale] hover:bg-secondary hover:text-foreground active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        // The sign-in form has its own button. On phones it can be below the fold, so this stays.
        path === "/login" && "mr-0 border border-input bg-secondary lg:hidden",
      )}
    >
      {offered ? null : <ArrowLeft className="size-4" aria-hidden />}
      {offered ? "Seguir sin cuenta" : "Volver a mi horario"}
    </Link>
  )
}
