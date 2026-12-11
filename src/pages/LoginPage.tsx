import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/authTypes.ts'
import { isSupabaseConfigured, supabase } from '../lib/supabase.ts'

type PortalMode = 'institution' | 'super-admin'
type CampusRole = 'Institution Admin' | 'Teacher / Faculty' | 'Student'

export function LoginPage() {
  const navigate = useNavigate()
  const { user, profile, loading, refreshProfile, signOut } = useAuth()
  const [portalMode, setPortalMode] = useState<PortalMode>('institution')
  const [workspaceSlug, setWorkspaceSlug] = useState('')
  const [campusRole, setCampusRole] = useState<CampusRole>('Institution Admin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [sessionReady, setSessionReady] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'Supabase environment variables are missing. Check .env for VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
      )
      return
    }
    if (portalMode === 'institution' && !workspaceSlug.trim()) {
      setErrorMsg('Enter your education system workspace ID.')
      return
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Enter a valid work or school email address.')
      return
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    setErrorMsg(null)
    setSessionReady(null)

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      setSubmitting(false)
      setErrorMsg(error.message)
      return
    }

    if (data.user) {
      const { data: profileRow, error: profileError } = await supabase
        .from('profiles')
        .select('role, tenant:tenants(name, slug)')
        .eq('id', data.user.id)
        .maybeSingle()

      if (profileError) {
        await refreshProfile()
        setSubmitting(false)
        setSessionReady(
          `Signed in to Supabase Auth as ${data.user.email}. Run supabase/schema.sql in your Supabase SQL Editor to enable tenant & role profile verification.`,
        )
        return
      }

      if (profileRow) {
        const tenantObj = Array.isArray(profileRow.tenant)
          ? profileRow.tenant[0]
          : profileRow.tenant

        if (portalMode === 'super-admin' && profileRow.role !== 'super_admin') {
          await supabase.auth.signOut()
          setSubmitting(false)
          setErrorMsg(
            'This account does not have Super Admin privileges. Switch to the Education System tab to sign in.',
          )
          return
        }

        if (
          portalMode === 'institution' &&
          tenantObj?.slug &&
          tenantObj.slug.toLowerCase() !== workspaceSlug.trim().toLowerCase()
        ) {
          await supabase.auth.signOut()
          setSubmitting(false)
          setErrorMsg(
            `This account belongs to workspace "${tenantObj.slug}.academe.edu", not "${workspaceSlug.trim()}".`,
          )
          return
        }
      }

      await refreshProfile()
      if (portalMode === 'institution') {
        navigate('/dashboard')
        return
      }
      setSessionReady(`Authenticated via Supabase as ${data.user.email}.`)
    }

    setSubmitting(false)
  }

  return (
    <section className="auth-section">
      <div className="container auth-grid">
        <aside className="auth-aside">
          <span className="mono-tag">PORTAL AUTHENTICATION</span>
          <h1>Sign in to your scoped LMS workspace.</h1>
          <p>
            Authenticate via Supabase Auth either as a customer education system
            (school admin, teacher, or student) or as the platform super admin.
          </p>

          <div className="auth-summary-box">
            <span className="console-kicker">ACTIVE SESSION TARGET</span>
            <dl className="auth-meta-list">
              <div>
                <dt>Supabase Connection</dt>
                <dd>{isSupabaseConfigured ? 'Connected' : 'Missing env keys'}</dd>
              </div>
              <div>
                <dt>Portal Layer</dt>
                <dd>
                  {portalMode === 'super-admin'
                    ? 'Global Super Admin'
                    : 'Education System Tenant'}
                </dd>
              </div>
              <div>
                <dt>Scope</dt>
                <dd>
                  {portalMode === 'super-admin'
                    ? 'All customer institutions & billing'
                    : `${workspaceSlug.trim() || 'your-school'}.academe.edu · ${campusRole}`}
                </dd>
              </div>
            </dl>
          </div>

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

          {!loading && user ? (
            <div className="demo-success" role="status">
              <span className="status-pill status-pill-green">
                Active Supabase Session
              </span>
              <h3>Signed in as {profile?.full_name ?? user.email}</h3>
              <p>
                Email: <strong>{user.email}</strong>
                {profile ? (
                  <>
                    {' '}
                    · Role: <strong>{profile.role}</strong>
                    {profile.tenant ? (
                      <>
                        {' '}
                        · Workspace:{' '}
                        <strong>
                          {profile.tenant.name} ({profile.tenant.slug}.academe.edu)
                        </strong>
                      </>
                    ) : null}
                  </>
                ) : (
                  ' · Run supabase/schema.sql to link tenant profile metadata.'
                )}
              </p>
              {sessionReady && <div className="auth-success">{sessionReady}</div>}
              <div className="callout-actions">
                <Link to="/dashboard" className="btn btn-primary">
                  Open Institute Dashboard
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void signOut()}
                >
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="modal-tabs" role="tablist" aria-label="Portal type">
                <button
                  type="button"
                  role="tab"
                  aria-selected={portalMode === 'institution'}
                  className={portalMode === 'institution' ? 'active' : ''}
                  onClick={() => {
                    setPortalMode('institution')
                    setErrorMsg(null)
                    setSessionReady(null)
                  }}
                >
                  Education System
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={portalMode === 'super-admin'}
                  className={portalMode === 'super-admin' ? 'active' : ''}
                  onClick={() => {
                    setPortalMode('super-admin')
                    setErrorMsg(null)
                    setSessionReady(null)
                  }}
                >
                  Super Admin
                </button>
              </div>

              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                {errorMsg && (
                  <div className="form-error" role="alert">
                    {errorMsg}
                  </div>
                )}
                {sessionReady && (
                  <div className="auth-success" role="status">
                    {sessionReady}
                  </div>
                )}

                {portalMode === 'institution' && (
                  <>
                    <label>
                      <span>Institution workspace ID</span>
                      <div className="slug-input">
                        <input
                          type="text"
                          value={workspaceSlug}
                          onChange={(e) => setWorkspaceSlug(e.target.value)}
                          placeholder="northbridge"
                          autoComplete="organization"
                        />
                        <span>.academe.edu</span>
                      </div>
                    </label>

                    <label>
                      <span>Role inside institution</span>
                      <select
                        value={campusRole}
                        onChange={(e) =>
                          setCampusRole(e.target.value as CampusRole)
                        }
                      >
                        <option value="Institution Admin">
                          Institution Admin
                        </option>
                        <option value="Teacher / Faculty">
                          Teacher / Faculty
                        </option>
                        <option value="Student">Student</option>
                      </select>
                    </label>
                  </>
                )}

                <label>
                  <span>
                    {portalMode === 'super-admin'
                      ? 'Operator email'
                      : 'Institution email'}
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      portalMode === 'super-admin'
                        ? 'operator@academe.io'
                        : 'admin@northbridge.edu'
                    }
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
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>Keep me signed in on this device</span>
                  </label>
                  <Link to="/contact" className="text-link">
                    Need access help?
                  </Link>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary auth-submit"
                  disabled={submitting}
                >
                  {submitting
                    ? 'Signing in...'
                    : portalMode === 'super-admin'
                      ? 'Log in as Super Admin'
                      : 'Log in to Workspace'}
                </button>
              </form>
            </>
          )}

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
