import { Link, Outlet } from '@tanstack/react-router'

import { isSupabaseConfigured } from '../lib/env'

/**
 * The frame every page sits inside: sticky header, section nav, content area.
 */
export function AppLayout() {
  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__inner">
          <Link to="/" className="brand">
            <span className="brand__mark" aria-hidden="true" />
            <span className="brand__text">Resale Inventory</span>
          </Link>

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
          </nav>
        </div>
      </header>

      {!isSupabaseConfigured && (
        <div className="setup-banner" role="status">
          <strong>Setup pending:</strong> paste your Supabase publishable key into{' '}
          <code>.env.local</code>, then restart the dev server. Nothing in Phase 0A
          talks to the database yet, so the app works fine in the meantime.
        </div>
      )}

      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
