"use client"

import { useEffect, useRef, useState } from "react"

import { loadTurnstile, requestToken } from "@/lib/account/turnstile"

/**
 * Where the captcha goes in a form, and a function that gets a token for one request. It takes no room
 * and nobody sees it, unless Cloudflare has doubts and asks the person to tick a box.
 */
export function useCaptcha() {
  const container = useRef<HTMLDivElement>(null)
  const [needed, setNeeded] = useState(false)
  useEffect(() => void loadTurnstile(), [])

  const getToken = async () => (container.current ? requestToken(container.current, setNeeded) : undefined)

  const captcha = (
    <div className={needed ? "grid gap-2" : "absolute size-0 overflow-hidden"}>
      <p role="status" className="text-sm font-medium empty:hidden">
        {needed ? "Confirma que eres una persona para seguir." : ""}
      </p>
      <div ref={container} />
    </div>
  )
  return { captcha, getToken }
}
