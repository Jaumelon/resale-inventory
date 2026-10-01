import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

import { isSupabaseConfigured } from './env'
import { supabase } from './supabase'

export type SessionState = {
  /** The signed-in session, or `null` when nobody is signed in. */
  session: Session | null
  /** `true` while we are still working out whether a stored session exists. */
  loading: boolean
}

/**
 * Tracks the Supabase auth session for the whole app.
 *
 * You stay signed in on each device: Supabase stores the session locally and
 * silently refreshes the token before it expires, so this survives closing the
 * browser, closing the installed app on a phone, and rebooting. Signing in is a
 * once-per-device event, not a per-visit one.
 */
export function useSession(): SessionState {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Without Supabase settings there is no session to look for, and calling
    // the client would fail. Fall straight through to the setup screen.
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }

    let active = true

    // Read whatever is already stored, then follow every later change
    // (sign in, sign out, token refresh).
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setLoading(false)
    })

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setLoading(false)
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  return { session, loading }
}
