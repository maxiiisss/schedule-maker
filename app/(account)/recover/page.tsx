import type { Metadata } from "next"

import { RecoverForm } from "@/components/account/recover-form"

export const metadata: Metadata = { title: "Recuperar contraseña" }

export default function RecoverPage() {
  return <RecoverForm />
}
