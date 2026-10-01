/**
 * Reads and validates the Supabase settings from `.env.local`.
 *
 * Vite only exposes variables that start with `VITE_`, and it inlines them at
 * build time. Anything here ends up in the shipped JavaScript, which is why
 * only the *public* key belongs in this file - never the `service_role` key.
 */

/** Values that are obviously still the placeholder text from `.env.example`. */
const PLACEHOLDER_PATTERN = /^(paste_|your_|change_?me|<)/i

const rawUrl = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const rawKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()

export const supabaseUrl = rawUrl
export const supabaseKey = rawKey

/**
 * `true` once the user has pasted a real key into `.env.local`.
 *
 * Phase 0A does not talk to Supabase yet, so the app runs fine without this.
 * The layout uses it to show a friendly reminder banner instead of failing
 * silently later.
 */
export const isSupabaseConfigured =
  rawUrl.startsWith('https://') &&
  rawKey.length > 20 &&
  !PLACEHOLDER_PATTERN.test(rawKey)
