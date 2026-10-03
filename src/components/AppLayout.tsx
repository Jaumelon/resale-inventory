import { Link, Outlet } from '@tanstack/react-router'

import { SignInPage } from '../features/auth/SignInPage'
import { useSession } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/env'
import { supabase } from '../lib/supabase'

/**
 * The frame every page sits inside: sticky header, section nav, content area.
 *
 * It also acts as the front door. Until there is a session, the router renders
 * nothing but the sign-in screen, so an unauthenticated visitor never sees the
 * app at all.
 */
export function AppLayout() {
  const { session, loading } = useSession()

  if (!isSupabaseConfigured) {
    return <SetupPendingScreen />
  }

  if (loading) {
    return (
      <div className="app-loading" role="status">
        <span className="app-loading__dot" aria-hidden="true" />
        <span>Loading your inventory…</span>
      </div>
    )
  }

  if (!session) {
    return <SignInPage />
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__inner">
          <Link to="/" className="brand">
            <span className="brand__mark" aria-hidden="true" />
            <span className="brand__text">Resale Inventory</span>
          </Link>

          <div className="topbar__actions">
            <nav className="nav" aria-label="Sections">
              <Link
                to="/"
                className="nav__link"
                activeProps={{ className: 'nav__link is-active' }}
                activeOptions={{ exact: true }}
              >
                Inventory
              </Link>
              <Link
                to="/sold"
                className="nav__link"
                activeProps={{ className: 'nav__link is-active' }}
              >
                Sold
              </Link>
              <Link
                to="/stats"
                className="nav__link"
                activeProps={{ className: 'nav__link is-active' }}
              >
                Stats
              </Link>
            </nav>

            <button
              type="button"
              className="account"
              title={session.user.email ?? 'Signed in'}
              onClick={() => void supabase.auth.signOut()}
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}

/**
 * Shown when the build has no Supabase settings at all. Signing in is
 * impossible in that state, so a sign-in form would be misleading.
 */
function SetupPendingScreen() {
  return (
    <div className="signin">
      <div className="signin__card">
        <div className="signin__brand">
          <span className="brand__mark" aria-hidden="true" />
          <span>Resale Inventory</span>
        </div>
        <h1 className="signin__title">Setup pending</h1>
        <p className="signin__text">
          This build has no Supabase settings, so it cannot sign in. Set{' '}
          <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in
          the environment that builds the app, then rebuild.
        </p>
      </div>
    </div>
  )
}
