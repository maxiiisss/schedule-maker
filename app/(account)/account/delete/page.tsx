import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { DeleteAccountForm } from "@/components/account/delete-account-form"
import { getAccountEmail } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Eliminar mi cuenta" }

export default async function DeleteAccountPage() {
  const email = await getAccountEmail()
  if (!email) redirect("/login")
  return <DeleteAccountForm email={email} />
}
