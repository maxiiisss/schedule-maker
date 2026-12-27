/** The user's own schedule. */
export const SCHEDULE_STORAGE_KEY = "schedule:v1"

/** One-shot message (sessionStorage) shown by the main page after an import. */
export const FLASH_STORAGE_KEY = "schedule:flash"

/** Which schedule of which account the one above is, and how it was when last saved there. */
export const ACCOUNT_LINK_STORAGE_KEY = "schedule:account"

/** Set when the person asked not to be kept signed in, to clean this browser once that session ends. */
export const SESSION_ONLY_STORAGE_KEY = "schedule:session-only"

/** The sign-in page was already offered on this browser. */
export const START_SEEN_STORAGE_KEY = "schedule:start-seen"

/** A shared schedule to save in the account (sessionStorage). */
export const PENDING_SCHEDULE_STORAGE_KEY = "schedule:pending"
