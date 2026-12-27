import { NextResponse } from "next/server"

import { getAccountEmail } from "@/lib/supabase/server"

/** Who is signed in, for the static schedule page. */
export async function GET() {
  return NextResponse.json(
    { email: await getAccountEmail() },
    { headers: { "Cache-Control": "private, no-store" } },
  )
}
