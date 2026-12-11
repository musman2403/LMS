import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/authTypes.ts'
import { isSupabaseConfigured, supabase } from '../lib/supabase.ts'

interface SignupFormState {
  institutionName: string
  workspaceSlug: string
  institutionType: string
  planTier: string
  fullName: string
  email: string
  password: string
  confirmPassword: string
  acceptedTerms: boolean
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function SignupPage() {
  const { refreshProfile } = useAuth()
  const [slugEdited, setSlugEdited] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [signupResult, setSignupResult] = useState<{
    userId: string
    needsConfirmation: boolean
  } | null>(null)

  const [form, setForm] = useState<SignupFormState>({
    institutionName: '',
    workspaceSlug: '',
    institutionType: 'School / K-12',
    planTier: 'Single Campus',
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptedTerms: false,
  })

  function handleInstitutionChange(name: string) {
    setForm((prev) => ({
      ...prev,
      institutionName: name,
      workspaceSlug: slugEdited ? prev.workspaceSlug : toSlug(name),
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'Supabase environment variables are missing. Check .env for VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
      )
      return
    }
    if (!form.institutionName.trim() || !form.workspaceSlug.trim()) {
      setErrorMsg('Enter your education system name and workspace subdomain.')
      return
    }
    if (!form.fullName.trim() || !form.email.trim() || !form.email.includes('@')) {
      setErrorMsg('Enter the primary administrator name and valid work email.')
      return
    }
    if (form.password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.')
      return
    }
    if (form.password !== form.confirmPassword) {
      setErrorMsg('Passwords do not match.')
      return
    }
    if (!form.acceptedTerms) {
      setErrorMsg('Please confirm the tenant workspace terms to continue.')
      return
    }

    setSubmitting(true)
    setErrorMsg(null)

    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        data: {
          full_name: form.fullName.trim(),
          institution_name: form.institutionName.trim(),
          workspace_slug: form.workspaceSlug.trim(),
          institution_type: form.institutionType,
          plan_tier: form.planTier,
          role: 'institution_admin',
        },
      },
    })

    if (error) {
      setSubmitting(false)
      setErrorMsg(error.message)
      return
    }

    if (data.session) {
      await refreshProfile()
    }

    setSubmitting(false)
    setSignupResult({
      userId: data.user?.id ?? 'pending',
      needsConfirmation: !data.session,
    })
  }

  return (
    <section className="auth-section">
      <div className="container auth-grid">
        <aside className="auth-aside">
          <span className="mono-tag">NEW INSTITUTION ONBOARDING</span>
          <h1>Create an isolated LMS workspace for your education system.</h1>
          <p>
            Registering creates your institution account in Supabase Auth and
            provisions your dedicated workspace and primary administrator
            profile.
          </p>

          <div className="auth-summary-box">
            <span className="console-kicker">PROVISIONING PREVIEW</span>
            <dl className="auth-meta-list">
              <div>
                <dt>Supabase Connection</dt>
                <dd>{isSupabaseConfigured ? 'Connected' : 'Missing env keys'}</dd>
              </div>
              <div>
                <dt>Workspace URL</dt>
                <dd>{form.workspaceSlug || 'your-school'}.academe.edu</dd>
              </div>
              <div>
                <dt>Selected Plan</dt>
                <dd>{form.planTier}</dd>
              </div>
            </dl>
          </div>

          <p className="auth-aside-note">
            Already registered? <Link to="/login">Log in to your workspace</Link>.
          </p>
        </aside>

        <div className="auth-card">
          <div className="auth-card-head">
            <span className="eyebrow">Create Workspace</span>
            <h2>Sign up your education system</h2>
          </div>

          {signupResult ? (
            <div className="demo-success" role="status">
              <span className="status-pill status-pill-green">
                {signupResult.needsConfirmation
                  ? 'Confirm Email to Activate'
                  : 'Workspace Account Created'}
              </span>
              <h3>{form.institutionName} is registered in Supabase Auth.</h3>
              <p>
                Workspace URL:{' '}
                <strong>{form.workspaceSlug}.academe.edu</strong> · Admin:{' '}
                <strong>{form.email}</strong> · Plan:{' '}
                <strong>{form.planTier}</strong>.{' '}
                {signupResult.needsConfirmation
                  ? 'Check your inbox for the Supabase confirmation link before logging in.'
                  : 'Your session is active and ready.'}
              </p>
              <div className="callout-actions">
                <Link to="/login" className="btn btn-primary">
                  Go to login
                </Link>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setSignupResult(null)
                    setSlugEdited(false)
                    setForm({
                      institutionName: '',
                      workspaceSlug: '',
                      institutionType: 'School / K-12',
                      planTier: 'Single Campus',
                      fullName: '',
                      email: '',
                      password: '',
                      confirmPassword: '',
                      acceptedTerms: false,
                    })
                  }}
                >
                  Register another school
                </button>
              </div>
            </div>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              {errorMsg && (
                <div className="form-error" role="alert">
                  {errorMsg}
                </div>
              )}

              <label>
                <span>Education system / institution name</span>
                <input
                  type="text"
                  value={form.institutionName}
                  onChange={(e) => handleInstitutionChange(e.target.value)}
                  placeholder="e.g. Crescent Valley Academy"
                />
              </label>

              <label>
                <span>Workspace subdomain</span>
                <div className="slug-input">
                  <input
                    type="text"
                    value={form.workspaceSlug}
                    onChange={(e) => {
                      setSlugEdited(true)
                      setForm({
                        ...form,
                        workspaceSlug: toSlug(e.target.value),
                      })
                    }}
                    placeholder="crescent-valley"
                  />
                  <span>.academe.edu</span>
                </div>
              </label>

              <div className="form-row">
                <label>
                  <span>Institution type</span>
                  <select
                    value={form.institutionType}
                    onChange={(e) =>
                      setForm({ ...form, institutionType: e.target.value })
                    }
                  >
                    <option>School / K-12</option>
                    <option>College / University</option>
                    <option>Training Academy</option>
                    <option>Multi-Campus Network</option>
                  </select>
                </label>

                <label>
                  <span>Starting plan</span>
                  <select
                    value={form.planTier}
                    onChange={(e) =>
                      setForm({ ...form, planTier: e.target.value })
                    }
                  >
                    <option>Single Campus</option>
                    <option>Multi-Campus Network</option>
                    <option>Enterprise SaaS</option>
                  </select>
                </label>
              </div>

              <div className="form-row">
                <label>
                  <span>Administrator full name</span>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) =>
                      setForm({ ...form, fullName: e.target.value })
                    }
                    placeholder="e.g. Sara Khan"
                    autoComplete="name"
                  />
                </label>

                <label>
                  <span>Administrator email</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    placeholder="admin@crescentvalley.edu"
                    autoComplete="email"
                  />
                </label>
              </div>

              <div className="form-row">
                <label>
                  <span>Password (min. 8 characters)</span>
                  <div className="password-field">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={(e) =>
                        setForm({ ...form, password: e.target.value })
                      }
                      placeholder="Create a password"
                      autoComplete="new-password"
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

                <label>
                  <span>Confirm password</span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.confirmPassword}
                    onChange={(e) =>
                      setForm({ ...form, confirmPassword: e.target.value })
                    }
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                  />
                </label>
              </div>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={form.acceptedTerms}
                  onChange={(e) =>
                    setForm({ ...form, acceptedTerms: e.target.checked })
                  }
                />
                <span>
                  I confirm this workspace is for an authorized education
                  organization.
                </span>
              </label>

              <button
                type="submit"
                className="btn btn-primary auth-submit"
                disabled={submitting}
              >
                {submitting
                  ? 'Provisioning account...'
                  : 'Create institution workspace'}
              </button>
            </form>
          )}

          <p className="auth-switch-copy">
            Already have a Super Admin or school account?{' '}
            <Link to="/login" className="text-link">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}
