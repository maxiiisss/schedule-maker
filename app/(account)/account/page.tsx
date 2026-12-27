import type { Metadata } from "next"
import Link from "next/link"
import { redirect } from "next/navigation"

import { Heading, linkClass, Notice } from "@/components/account/form-parts"
import { SignOutButton } from "@/components/account/sign-out-button"
import { getAccountEmail } from "@/lib/supabase/server"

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
    <div className="grid gap-6">
      <Heading title="Mi cuenta">
        Entraste como <strong className="font-medium text-foreground [overflow-wrap:anywhere]">{email}</strong>.
      </Heading>
      {password ? <Notice>Tu contraseña cambió. En una hora como máximo se cerrará tu sesión en los demás dispositivos.</Notice> : null}
      <p className="text-sm text-muted-foreground text-pretty">
        Tus horarios se guardan en tu cuenta y los ves en cualquier dispositivo donde entres.
      </p>
      <div className="grid justify-items-start gap-2">
        <Link href="/account/password" className={linkClass}>
          Cambiar contraseña
        </Link>
        <SignOutButton />
      </div>
    </div>
  )
}
