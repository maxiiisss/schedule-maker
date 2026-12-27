/** Seconds to wait before asking for another code: longer each time, so nobody floods an inbox. */
const WAITS = [60, 120, 300]

/** `sent` is how many codes this screen has already sent again. */
export function resendWait(sent: number): number {
  return WAITS[Math.min(sent, WAITS.length - 1)]
}

/**
 * Supabase also makes people wait between two emails, and says for how long only in the text of the
 * error. Undefined means that the error is about something else, such as the hourly limit.
 */
export function serverWait(error: { code?: string; message: string }): number | undefined {
  if (error.code !== "over_email_send_rate_limit") return undefined
  const seconds = /after (\d+) second/.exec(error.message)?.[1]
  return seconds ? Math.max(1, Number(seconds)) : undefined
}

export function formatWait(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}
