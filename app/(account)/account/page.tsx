import { KeyRound, Trash2 } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"

import { Heading, Notice } from "@/components/account/form-parts"
import { SignOutButton } from "@/components/account/sign-out-button"
import { PrivacyLink } from "@/components/privacy-link"
import { buttonVariants } from "@/components/ui/button"
import { getAccountEmail } from "@/lib/supabase/server"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Mi cuenta" }

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ password?: string }>
}) {
  const email = await getAccountEmail()
  if (!email) redirect("/login")
  const { password } = await searchParams

  return (
    <div className="grid gap-7">
      <Heading title="Mi cuenta">
        Entraste como <strong className="font-medium text-foreground [overflow-wrap:anywhere]">{email}</strong>.
      </Heading>
      {password ? <Notice>Tu contraseña cambió. En una hora como máximo se cerrará tu sesión en los demás dispositivos.</Notice> : null}
      <Section title="Contraseña" text="Elige otra cuando quieras. Tu cuenta y tus horarios siguen igual.">
        <Link href="/account/password" className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}>
          <KeyRound className="size-4" aria-hidden />
          Cambiar contraseña
        </Link>
      </Section>
      <Section
        title="Cerrar sesión"
        text="Sales solo de este dispositivo y tu horario se quita de aquí. Sigue guardado en tu cuenta para cuando vuelvas."
      >
        <SignOutButton />
      </Section>
      {/* Apart and in red, so nobody takes it for one of the two above. */}
      <div className="mt-4 rounded-lg border border-destructive/40 p-4">
        <Section
          title="Eliminar la cuenta"
          text="Queda desactivada 6 meses y después se borra con todos tus horarios. Si solo quieres salir, usa «Salir de mi cuenta»."
        >
          <Link href="/account/delete" className={cn(buttonVariants({ variant: "destructive" }), "h-11 px-4")}>
            <Trash2 className="size-4" aria-hidden />
            Eliminar mi cuenta
          </Link>
        </Section>
      </div>
      <p className="text-sm text-muted-foreground">
        Qué guardamos y por cuánto tiempo: <PrivacyLink />.
      </p>
    </div>
  )
}

function Section({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="grid justify-items-start gap-3">
      <div className="grid gap-1">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground text-pretty">{text}</p>
      </div>
      {children}
    </section>
  )
}
