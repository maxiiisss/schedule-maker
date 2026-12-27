/** Public key of the Turnstile widget. Without it no captcha is asked for, which only works if Supabase asks for none. */
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
/** How long to wait for an answer when the person has nothing to do. */
const TIMEOUT_MS = 20_000
/** Turnstile needs this width for its normal shape. */
const NORMAL_WIDTH = 300

interface Turnstile {
  render(container: HTMLElement, options: Record<string, unknown>): string | undefined
  remove(widgetId: string): void
}

declare global {
  interface Window {
    turnstile?: Turnstile
  }
}

let loading: Promise<Turnstile | undefined> | undefined

/** Resolves to nothing when it cannot load, for example because a blocker stops it. The next call tries again. */
export function loadTurnstile(): Promise<Turnstile | undefined> {
  if (!SITE_KEY) return Promise.resolve(undefined)
  loading ??= new Promise((resolve) => {
    const script = document.createElement("script")
    const finish = () => {
      if (!window.turnstile) {
        loading = undefined
        script.remove()
      }
      resolve(window.turnstile)
    }
    script.src = SCRIPT_URL
    script.async = true
    script.onload = finish
    script.onerror = finish
    document.head.append(script)
  })
  return loading
}

/**
 * Asks Cloudflare for a token, which works once and for 5 minutes, so each request to Supabase gets its own.
 * Resolves to nothing if there is none: Supabase then refuses the request and the form says why.
 */
export async function requestToken(
  container: HTMLElement,
  onInteractive: (needed: boolean) => void,
): Promise<string | undefined> {
  const turnstile = await loadTurnstile()
  if (!turnstile) return undefined
  // The container has no size until the person has something to do, so the form is measured.
  const width = container.closest("form")?.clientWidth ?? 0

  let widget: string | undefined
  let timer: number | undefined
  const token = await new Promise<string | undefined>((resolve) => {
    const giveUp = () => resolve(undefined)
    timer = window.setTimeout(giveUp, TIMEOUT_MS)
    try {
      widget = turnstile.render(container, {
        sitekey: SITE_KEY,
        appearance: "interaction-only",
        theme: "dark",
        language: "es",
        size: width < NORMAL_WIDTH ? "compact" : "flexible",
        "response-field": false,
        callback: resolve,
        "error-callback": () => {
          giveUp()
          return true
        },
        "unsupported-callback": giveUp,
        "before-interactive-callback": () => {
          // Now it depends on the person, who can take as long as they need.
          window.clearTimeout(timer)
          onInteractive(true)
        },
      })
    } catch {
      giveUp()
    }
  })
  window.clearTimeout(timer)
  if (widget) turnstile.remove(widget)
  onInteractive(false)
  return token
}
