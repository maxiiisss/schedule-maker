/** The session cookie of Supabase, which can be split in numbered parts. */
export const SESSION_COOKIE = /(?:^|; )sb-[^=]+-auth-token(?:\.\d+)?=/

export const hasSession = () => SESSION_COOKIE.test(document.cookie)

/** Present while the person asked not to be kept signed in. It ends with the browser, like the session. */
export const SESSION_ONLY_COOKIE = "session-only"

export const isSessionOnly = (cookies: { name: string }[]) =>
  cookies.some(({ name }) => name === SESSION_ONLY_COOKIE)

/**
 * How to write a cookie of Supabase, which would otherwise last 400 days. Without an end date the
 * browser drops it when it closes. One being deleted (`maxAge: 0`) stays that way.
 */
export function sessionCookie<T extends { maxAge?: number; expires?: unknown }>(options: T, sessionOnly: boolean): T {
  if (!sessionOnly || options.maxAge === 0) return options
  return { ...options, maxAge: undefined, expires: undefined }
}
