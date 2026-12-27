import type { Metadata } from "next"

import { ScheduleView } from "@/components/schedule/schedule-view"
import { StartGate } from "@/components/schedule/start-gate"
import { ACCOUNTS_ENABLED } from "@/lib/supabase/config"

export const metadata: Metadata = {
  alternates: { canonical: "/" },
}

export default function Page() {
  return (
    <main className="min-h-svh bg-background">
      {ACCOUNTS_ENABLED ? <StartGate /> : null}
      <ScheduleView />
    </main>
  )
}
