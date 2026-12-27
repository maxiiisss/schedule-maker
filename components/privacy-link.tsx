/** Opens apart, so nobody loses what they were typing. */
export function PrivacyLink({ children = "aviso de privacidad" }: { children?: string }) {
  return (
    <a
      href="/privacy"
      target="_blank"
      className="rounded text-sky underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {children}
      <span className="sr-only"> (se abre en otra pestaña)</span>
    </a>
  )
}
