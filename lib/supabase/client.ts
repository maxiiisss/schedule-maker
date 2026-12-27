import { createBrowserClient } from "@supabase/ssr"

import { SUPABASE_KEY, SUPABASE_URL } from "./config"

/**
 * Supabase in the browser. Signing in happens here and not in the server so that Supabase's
 * rate limits count each visitor, instead of everyone sharing the address of our server.
 */
export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_KEY)
}
