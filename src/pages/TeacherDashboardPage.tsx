import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/authTypes.ts'
import { LANGUAGES, TRANSLATIONS, type AppLanguage } from '../utils/i18n.ts'

type TeacherSection = 'overview' | 'classes' | 'assignments' | 'attendance' | 'grades' | 'announcements'

export function TeacherDashboardPage() {
  const navigate = useNavigate()
  const { signOut, profile } = useAuth()
  const [section, setSection] = useState<TeacherSection>('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [language] = useState<AppLanguage>('en')
  const t = TRANSLATIONS[language]

  const handleSignOut = async () => {
    try {
      await signOut()
    } finally {
      navigate('/')
    }
  }

  const SECTIONS: { key: TeacherSection; label: string; title: string; subtitle: string }[] = [
    { key: 'overview', label: 'Overview', title: 'Teacher Overview', subtitle: 'Summary of your assigned classes, students, and tasks.' },
    { key: 'classes', label: 'My Classes', title: 'Assigned Classes', subtitle: 'View course schedules, syllabi, and enrolled students.' },
    { key: 'assignments', label: 'Assignments', title: 'Assignments & Quizzes', subtitle: 'Create, grade, and review student homework and assessments.' },
    { key: 'attendance', label: 'Attendance', title: 'Class Attendance', subtitle: 'Mark and review daily attendance records.' },
    { key: 'grades', label: 'Gradebook', title: 'Student Gradebook', subtitle: 'Record and publish student exam and assignment scores.' },
    { key: 'announcements', label: 'Announcements', title: 'Announcements', subtitle: 'Broadcast notices to your classes.' },
  ]

  const activeMeta = SECTIONS.find((s) => s.key === section) || SECTIONS[0]

  return (
    <div className="dash-shell" dir={LANGUAGES[language].dir}>
      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="dash-brand-block">
          <Link to="/" className="dash-brand-link">
            <strong>{profile?.tenant?.name ?? 'Academe'}</strong>
            <span>{t.workspace}</span>
          </Link>
          <button
            type="button"
            className="dash-close-sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            ✕
          </button>
        </div>

        <nav className="dash-nav" aria-label="Teacher navigation">
          {SECTIONS.map((s) => (
            <button
              key={s.key}
              type="button"
              className={`dash-nav-item ${section === s.key ? 'active' : ''}`}
              onClick={() => {
                setSection(s.key)
                setSidebarOpen(false)
              }}
            >
              <span>{s.label}</span>
            </button>
          ))}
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
            <button
              type="button"
              className="dash-menu-btn"
              onClick={() => setSidebarOpen(true)}
            >
              {t.menu}
            </button>
            <div>
              <h1>{activeMeta.title}</h1>
              <p>{activeMeta.subtitle}</p>
            </div>
          </div>
        </header>

        <div className="dash-content">
          {section === 'overview' && (
            <div className="dash-grid">
              <div className="dash-panel">
                <h3>Welcome back, {profile?.full_name || 'Teacher'}</h3>
                <p>You have 4 active courses and 128 students enrolled this semester.</p>
              </div>
              <div className="dash-panel">
                <h3>Quick Stats</h3>
                <ul style={{ paddingLeft: '1.2rem', marginTop: '0.5rem', lineHeight: '1.8' }}>
                  <li>Active Courses: 4</li>
                  <li>Pending Assignments to Grade: 14</li>
                  <li>Today&apos;s Attendance Marked: Yes</li>
                </ul>
              </div>
            </div>
          )}

          {section === 'classes' && (
            <div className="dash-panel">
              <h3>Assigned Classes & Schedules</h3>
              <p style={{ marginTop: '0.5rem', color: 'var(--muted)' }}>List of courses you teach this term.</p>
              <div style={{ marginTop: '1rem', overflowX: 'auto' }}>
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Course Code</th>
                      <th>Course Title</th>
                      <th>Schedule</th>
                      <th>Enrolled Students</th>
                      <th>Room</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>MTH-101</td>
                      <td>Advanced Calculus & Linear Algebra</td>
                      <td>Mon, Wed 09:00 AM</td>
                      <td>34</td>
                      <td>Hall 3B</td>
                    </tr>
                    <tr>
                      <td>PHY-201</td>
                      <td>Mechanics & Thermodynamics</td>
                      <td>Tue, Thu 11:00 AM</td>
                      <td>42</td>
                      <td>Lab 12</td>
                    </tr>
                    <tr>
                      <td>CSC-301</td>
                      <td>Data Structures & Algorithms</td>
                      <td>Fri 02:00 PM</td>
                      <td>52</td>
                      <td>Computer Lab A</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'assignments' && (
            <div className="dash-panel">
              <h3>Assignments & Assessments</h3>
              <p style={{ marginTop: '0.5rem', color: 'var(--muted)' }}>Create and manage homework assignments and quizzes.</p>
              <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ padding: '1rem', background: 'var(--surface-subtle)', borderRadius: 'var(--radius-md)' }}>
                  <strong>Assignment #3: Multivariable Limits</strong>
                  <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Due: 25th Dec 2026 • Course: MTH-101 • Submissions: 28/34</p>
                </div>
                <div style={{ padding: '1rem', background: 'var(--surface-subtle)', borderRadius: 'var(--radius-md)' }}>
                  <strong>Midterm Quiz: Thermodynamics</strong>
                  <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Due: 18th Dec 2026 • Course: PHY-201 • Submissions: 40/42</p>
                </div>
              </div>
            </div>
          )}

          {section === 'attendance' && (
            <div className="dash-panel">
              <h3>Daily Attendance Tracker</h3>
              <p style={{ marginTop: '0.5rem', color: 'var(--muted)' }}>Record student presence for today&apos;s lectures.</p>
              <div style={{ marginTop: '1rem' }}>
                <p>Select course to mark attendance: <strong>MTH-101 (Calculus)</strong></p>
                <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--surface-subtle)', borderRadius: 'var(--radius-md)' }}>
                  <p>Attendance is 94% on average across your classes this week.</p>
                </div>
              </div>
            </div>
          )}

          {section === 'grades' && (
            <div className="dash-panel">
              <h3>Student Gradebook</h3>
              <p style={{ marginTop: '0.5rem', color: 'var(--muted)' }}>Enter and update student performance metrics.</p>
              <div style={{ marginTop: '1rem', overflowX: 'auto' }}>
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Student Name</th>
                      <th>Course</th>
                      <th>Quiz 1</th>
                      <th>Midterm</th>
                      <th>Final Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>STU-1001</td>
                      <td>Hassan Ali</td>
                      <td>MTH-101</td>
                      <td>88%</td>
                      <td>91%</td>
                      <td>A</td>
                    </tr>
                    <tr>
                      <td>STU-1002</td>
                      <td>Fatima Noor</td>
                      <td>MTH-101</td>
                      <td>95%</td>
                      <td>94%</td>
                      <td>A+</td>
                    </tr>
                    <tr>
                      <td>STU-1003</td>
                      <td>Bilal Ahmed</td>
                      <td>MTH-101</td>
                      <td>72%</td>
                      <td>68%</td>
                      <td>C+</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'announcements' && (
            <div className="dash-panel">
              <h3>Class Announcements</h3>
              <p style={{ marginTop: '0.5rem', color: 'var(--muted)' }}>Broadcast notices to your enrolled classes.</p>
              <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--surface-subtle)', borderRadius: 'var(--radius-md)' }}>
                <strong>Important: Extra Lecture on Friday</strong>
                <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Posted on 15 Dec 2026 • Sent to MTH-101</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
