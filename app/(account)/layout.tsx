import type { Metadata } from "next"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"

import { Logo } from "@/components/schedule/schedule-sidebar"
import { ACCOUNTS_ENABLED } from "@/lib/supabase/config"

export const metadata: Metadata = { robots: { index: false } }

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  if (!ACCOUNTS_ENABLED) notFound()

  return (
    <div className="flex min-h-svh flex-col px-4 pb-10 pt-3 sm:px-5 roomy:pt-6">
      <nav aria-label="Navegación" className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
        <Link
          href="/"
          className="flex h-11 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <Logo />
          <span className="text-[15px] font-semibold tracking-tight">Sin Topes</span>
        </Link>
        <Link
          href="/"
          className="inline-flex h-11 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-muted-foreground hover:bg-white/[0.07] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Volver a mi horario
        </Link>
      </nav>
      <main className="mx-auto w-full max-w-sm pt-10 roomy:pt-20">{children}</main>
    </div>
  )
}
