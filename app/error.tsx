"use client"

import Link from "next/link"
import { useEffect } from "react"

/** Shown when a page crashes, instead of the framework's own screen, which is in English. */
export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-[22px] font-semibold tracking-tight text-balance">No pudimos mostrar esta página</h1>
      <p className="max-w-[44ch] text-[13px] text-muted-foreground text-pretty">
        Algo falló al cargarla. Vuelve a intentarlo; si sigue igual, espera unos minutos y abre la página de nuevo.
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={retry}
          className="inline-flex h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-[background-color,scale] hover:bg-primary/85 active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Volver a intentar
        </button>
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-md px-4 text-sm font-medium text-muted-foreground transition-[background-color,color,scale] hover:bg-white/[0.07] hover:text-foreground active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Ir a mi horario
        </Link>
      </div>
    </main>
  )
}
