import type { Metadata } from "next"
import { redirect } from "next/navigation"

import { SignInForm } from "@/components/account/sign-in-form"
import { getAccountEmail } from "@/lib/supabase/server"

export const metadata: Metadata = { title: "Entrar" }

export default async function SignInPage() {
  if (await getAccountEmail()) redirect("/account")
  return <SignInForm />
}
