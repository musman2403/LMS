import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/authTypes.ts'
import { isSupabaseConfigured, supabase } from '../lib/supabase.ts'

interface SignupFormState {
  fullName: string
  email: string
  institutionName: string
  password: string
  confirmPassword: string
}

interface CaptchaQuestion {
  a: number
  b: number
  answer: number
}

function randomCaptcha(): CaptchaQuestion {
  const a = Math.floor(Math.random() * 9) + 1
  const b = Math.floor(Math.random() * 9) + 1
  return { a, b, answer: a + b }
}

export function SignupPage() {
  const { refreshProfile } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [captcha, setCaptcha] = useState<CaptchaQuestion>(randomCaptcha())
  const [captchaAnswer, setCaptchaAnswer] = useState('')
  const [signupResult, setSignupResult] = useState<{
    userId: string
    needsConfirmation: boolean
  } | null>(null)

  const [form, setForm] = useState<SignupFormState>({
    fullName: '',
    email: '',
    institutionName: '',
    password: '',
    confirmPassword: '',
  })

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'Supabase environment variables are missing. Check .env for VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
      )
      return
    }
    if (!form.fullName.trim()) {
      setErrorMsg('Enter the administrator full name.')
      return
    }
    if (!form.email.trim() || !form.email.includes('@')) {
      setErrorMsg('Enter a valid email address.')
      return
    }
    if (!form.institutionName.trim()) {
      setErrorMsg('Enter your education institution name.')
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
    if (Number(captchaAnswer) !== captcha.answer) {
      setErrorMsg('Captcha answer is incorrect. Please try again.')
      setCaptcha(randomCaptcha())
      setCaptchaAnswer('')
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
          role: 'institution_admin',
        },
      },
    })

    if (error) {
      setSubmitting(false)
      setErrorMsg(error.message)
      setCaptcha(randomCaptcha())
      setCaptchaAnswer('')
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
          <p className="auth-aside-note">
            Already registered?{' '}
            <Link to="/login">Log in to your workspace</Link>.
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
                Admin email: <strong>{form.email}</strong> ·{' '}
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
                    setCaptcha(randomCaptcha())
                    setCaptchaAnswer('')
                    setForm({
                      fullName: '',
                      email: '',
                      institutionName: '',
                      password: '',
                      confirmPassword: '',
                    })
                  }}
                >
                  Register another institution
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
                <span>Full name</span>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  placeholder="e.g. Sara Khan"
                  autoComplete="name"
                />
              </label>

              <label>
                <span>Email</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="admin@crescentvalley.edu"
                  autoComplete="email"
                />
              </label>

              <label>
                <span>Education institution name</span>
                <input
                  type="text"
                  value={form.institutionName}
                  onChange={(e) =>
                    setForm({ ...form, institutionName: e.target.value })
                  }
                  placeholder="e.g. Crescent Valley Academy"
                />
              </label>

              <label>
                <span>Password (min. 8 characters)</span>
                <div className="password-field">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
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

              <label className="captcha-label">
                <span>
                  Captcha verification &mdash; what is{' '}
                  <strong>{captcha.a} + {captcha.b}</strong>?
                </span>
                <input
                  type="number"
                  value={captchaAnswer}
                  onChange={(e) => setCaptchaAnswer(e.target.value)}
                  placeholder="Answer"
                  autoComplete="off"
                  min="0"
                />
              </label>

              <button
                type="submit"
                className="btn btn-primary auth-submit"
                disabled={submitting}
              >
                {submitting ? 'Provisioning account...' : 'Create institution workspace'}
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
