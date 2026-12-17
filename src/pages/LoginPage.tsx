import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/authTypes.ts'
import { isSupabaseConfigured, supabase } from '../lib/supabase.ts'

export function LoginPage() {
  const navigate = useNavigate()
  const { refreshProfile } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.')
      return
    }

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'Supabase environment variables are missing. Check .env before signing in.',
      )
      return
    }

    setSubmitting(true)
    setErrorMsg(null)

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      setSubmitting(false)
      setErrorMsg(error.message)
      return
    }

    await refreshProfile()
    setSubmitting(false)
    navigate('/dashboard')
  }

  async function handleGoogleSignIn() {
    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'Supabase environment variables are missing. Check .env before signing in.',
      )
      return
    }
    setErrorMsg(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
    })
    if (error) {
      setErrorMsg(error.message)
    }
  }

  return (
    <section className="auth-section">
      <div className="container auth-grid">
        <aside className="auth-aside">
          <span className="mono-tag">PORTAL AUTHENTICATION</span>
          <h1>Welcome back to Academe.</h1>
          <p>
            Sign in with your email and password to open your institute
            workspace.
          </p>
          <p className="auth-aside-note">
            New education system?{' '}
            <Link to="/signup">Create an institution workspace</Link>.
          </p>
        </aside>

        <div className="auth-card">
          <div className="auth-card-head">
            <span className="eyebrow">Account Access</span>
            <h2>Log in to Academe</h2>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {errorMsg && (
              <div className="form-error" role="alert">
                {errorMsg}
              </div>
            )}

            <label>
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@institution.edu"
                autoComplete="email"
              />
            </label>

            <label>
              <span>Password</span>
              <div className="password-field">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <div className="auth-options-row">
              <Link to="/contact" className="text-link">
                Need access help?
              </Link>
            </div>

            <button
              type="submit"
              className="btn btn-primary auth-submit"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Log in'}
            </button>
          </form>

          <div className="auth-divider" aria-hidden="true">
            <span>or</span>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-gmail"
            onClick={handleGoogleSignIn}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.19-2.08H12Z"
              />
              <path
                fill="#34A853"
                d="M12 22c2.7 0 4.96-.89 6.62-2.42l-3.3-2.56c-.91.61-2.07.98-3.32.98-2.55 0-4.71-1.72-5.48-4.04H3.11v2.64A10 10 0 0 0 12 22Z"
              />
              <path
                fill="#4A90E2"
                d="M6.52 13.96A6 6 0 0 1 6.2 12c0-.68.12-1.34.32-1.96V7.4H3.11A10 10 0 0 0 2 12c0 1.61.39 3.14 1.11 4.6l3.41-2.64Z"
              />
              <path
                fill="#FBBC05"
                d="M12 6c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 3.01 14.7 2 12 2A10 10 0 0 0 3.11 7.4l3.41 2.64C7.29 7.72 9.45 6 12 6Z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <p className="auth-switch-copy">
            Don&apos;t have an education system workspace yet?{' '}
            <Link to="/signup" className="text-link">
              Sign up here
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}
