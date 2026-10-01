import { createClient } from '@supabase/supabase-js'

import { supabaseKey, supabaseUrl } from './env'

/**
 * The single Supabase client for the whole app.
 *
 * Nothing queries it yet - Phase 1 adds the item tables and the first real
 * reads. For now it just proves the wiring is in place.
 *
 * Fallbacks keep `createClient` from throwing while `.env.local` still holds
 * the placeholder key, so the app can boot and show its setup banner.
 */
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-key',
)
