/**
 * Text from a link, a backup or the storage, without what nobody can type or see: control characters,
 * halves of an emoji, which the database refuses to save, and marks that show the text back to front.
 */
export const plainText = (text: string) => text.replace(/[\p{Cc}\p{Cs}\u202A-\u202E\u2066-\u2069]/gu, "")

/** False for text made only of spaces and invisible characters. */
export const hasVisibleText = (text: string) => /[^\p{Z}\p{C}\u2800\u3164]/u.test(text)
