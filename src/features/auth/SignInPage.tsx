import type { FormEvent } from 'react'
import { useState } from 'react'

import { supabase } from '../../lib/supabase'

/**
 * The only screen a stranger ever sees.
 *
 * There is deliberately no sign-up form: the single account is created by hand
 * in the Supabase dashboard and public sign-ups are switched off, so this app
 * cannot be joined by anyone else even if someone finds the URL.
 */
export function SignInPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError(null)

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (signInError) {
      // Supabase's raw message is accurate but unfriendly for the common case.
      setError(
        signInError.message === 'Invalid login credentials'
          ? 'That email and password combination did not match.'
          : signInError.message,
      )
      setBusy(false)
      return
    }

    // On success the listener in useSession swaps this screen for the app,
    // so there is nothing to navigate to here.
  }

  return (
    <div className="signin">
      <form className="signin__card" onSubmit={handleSubmit}>
        <div className="signin__brand">
          <span className="brand__mark" aria-hidden="true" />
          <span>Resale Inventory</span>
        </div>

        <h1 className="signin__title">Sign in</h1>
        <p className="signin__text">
          Your inventory is private. Use the account you created in Supabase.
        </p>

        <label className="field">
          <span className="field__label">Email</span>
          <input
            className="field__input"
            type="email"
            name="email"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>

        <label className="field">
          <span className="field__label">Password</span>
          <input
            className="field__input"
            type="password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {error && (
          <p className="signin__error" role="alert">
            {error}
          </p>
        )}

        <button
          className="button button--primary signin__submit"
          type="submit"
          disabled={busy}
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>

        <p className="signin__hint">
          You only need to do this once per device. After that you stay signed in.
        </p>
      </form>
    </div>
  )
}
