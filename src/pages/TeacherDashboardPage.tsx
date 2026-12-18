import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/authTypes.ts'
import { LANGUAGES, TRANSLATIONS, type AppLanguage } from '../utils/i18n.ts'

export function TeacherDashboardPage() {
  const navigate = useNavigate()
  const { signOut, profile } = useAuth()
  const [language] = useState<AppLanguage>('en')
  const t = TRANSLATIONS[language]

  const handleSignOut = async () => {
    try {
      await signOut()
    } finally {
      navigate('/')
    }
  }

  return (
    <div className="dash-shell" dir={LANGUAGES[language].dir}>
      <aside className="dash-sidebar open">
        <div className="dash-brand-block">
          <Link to="/" className="dash-brand-link">
            <strong>{profile?.tenant?.name ?? 'Academe'}</strong>
            <span>{t.workspace}</span>
          </Link>
        </div>

        <nav className="dash-nav" aria-label="Institute navigation">
          <div className="dash-nav-item active">
            <span>Teacher Overview</span>
          </div>
        </nav>

        <div className="dash-sidebar-footer">
          <button
            type="button"
            className="dash-signout-btn"
            onClick={() => void handleSignOut()}
          >
            {t.sign_out}
          </button>
        </div>
      </aside>

      <div className="dash-main-area">
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <div>
              <h1>Teacher Dashboard</h1>
              <p>Manage your classes and students.</p>
            </div>
          </div>
        </header>

        <div className="dash-content">
          <div className="dash-panel">
            <p>Welcome, {profile?.full_name || 'Teacher'}.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
