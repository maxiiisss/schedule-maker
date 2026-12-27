export const MIN_PASSWORD_LENGTH = 8
/** Must match "Email OTP length" in Supabase. */
export const CODE_LENGTH = 6
/** bcrypt ignores everything after 72 bytes, so Supabase rejects longer passwords. */
const MAX_PASSWORD_BYTES = 72

export function emailError(email: string): string | undefined {
  const text = email.trim()
  if (!text) return "Escribe tu correo."
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return "Revisa el correo: debería verse como nombre@correo.cl."
}

export function newPasswordError(password: string): string | undefined {
  if (!password) return "Escribe una contraseña."
  if (password.length < MIN_PASSWORD_LENGTH) return `Usa al menos ${MIN_PASSWORD_LENGTH} caracteres.`
  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) return "Usa una contraseña más corta."
}

export function codeError(code: string): string | undefined {
  if (!code) return "Escribe el código que te enviamos."
  if (!new RegExp(`^\\d{${CODE_LENGTH}}$`).test(code)) return `El código tiene ${CODE_LENGTH} números.`
}

/** What to tell the user for an error code of Supabase Auth. */
export function authErrorMessage(code: string | undefined): string {
  switch (code) {
    case "invalid_credentials":
      return "El correo o la contraseña no coinciden."
    case "weak_password":
      return "Esa contraseña es fácil de adivinar. Prueba con una más larga."
    case "same_password":
      return "Esa ya es tu contraseña. Elige una distinta."
    case "email_address_invalid":
      return "Ese correo no es válido. Revisa que esté bien escrito."
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Hubo demasiados intentos. Espera unos minutos y vuelve a probar."
    case "captcha_failed":
      return "No pudimos comprobar que eres una persona. Si usas un bloqueador, desactívalo en esta página y vuelve a intentarlo."
    case "signup_disabled":
      return "Por ahora no se pueden crear cuentas nuevas."
    case "session_not_found":
    case "session_expired":
      return "Tu sesión terminó. Vuelve a entrar para seguir."
    default:
      return "No se pudo completar. Revisa tu conexión y vuelve a intentarlo."
  }
}
