import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { NewPasswordForm } from "@/components/account/new-password-form"
import { getAccountEmail } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Cambiar contraseña" }

export default async function NewPasswordPage() {
  const email = await getAccountEmail()
  if (!email) redirect("/entrar")
  return <NewPasswordForm email={email} />
}
