import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { SignUpForm } from "@/components/account/sign-up-form"
import { getAccountEmail } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Crear cuenta" }

export default async function SignUpPage() {
  if (await getAccountEmail()) redirect("/account")
  return <SignUpForm />
}
