import type { Metadata } from "next"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { MovingCalendar } from "@/components/account/moving-calendar"
import { Logo } from "@/components/schedule/schedule-sidebar"
import { ACCOUNTS_ENABLED } from "@/lib/supabase/config"

export const metadata: Metadata = { robots: { index: false } }

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  if (!ACCOUNTS_ENABLED) notFound()

  return (
    <div className="relative grid min-h-svh lg:grid-cols-2">
      {/* Across the whole page and over the calendar, so each link sits in its corner. */}
      <nav
        aria-label="Navegación"
        className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 px-4 pt-3 sm:px-8 roomy:pt-6"
      >
        <Link
          href="/"
          className="flex h-11 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Logo />
          <span className="text-[15px] font-semibold tracking-tight">Sin Topes</span>
        </Link>
        <Link
          href="/"
          className="-mr-2 inline-flex h-11 items-center gap-1.5 rounded-md bg-background/80 px-3 text-sm font-medium text-foreground/85 transition-[color,background-color,scale] hover:bg-secondary hover:text-foreground active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Volver a mi horario
        </Link>
      </nav>
      <div className="flex min-w-0 flex-col px-4 pb-10 sm:px-8 short:pt-16 lg:pt-20">
        {/* Phones and tablets get a low strip instead of the panel. Each one only runs where it shows. */}
        <MovingCalendar size="low" className="-mx-4 h-44 sm:-mx-8 sm:h-60 short:hidden lg:hidden" />
        <main className="mx-auto w-full max-w-sm pt-5 lg:my-auto lg:pb-10 lg:pt-0">{children}</main>
      </div>
      <div className="hidden lg:block">
        <MovingCalendar size="tall" className="sticky top-0 h-svh" />
      </div>
    </div>
  )
}
