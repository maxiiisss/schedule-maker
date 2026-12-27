export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? ""

/**
 * Accounts are optional: when this is off the app works as always and hides them. The switch is
 * separate because the Supabase integration adds the other two variables to Vercel by itself.
 */
export const ACCOUNTS_ENABLED =
  process.env.NEXT_PUBLIC_ACCOUNTS === "on" && Boolean(SUPABASE_URL && SUPABASE_KEY)

/** On the server: Vercel is always HTTPS, and a local build is not. */
export const SECURE_COOKIES = Boolean(process.env.VERCEL)
