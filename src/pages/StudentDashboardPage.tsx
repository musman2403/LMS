import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/authTypes.ts'
import { LANGUAGES, TRANSLATIONS, type AppLanguage } from '../utils/i18n.ts'

type StudentSection = 'overview' | 'courses' | 'assignments' | 'attendance' | 'grades' | 'fees' | 'announcements'

export function StudentDashboardPage() {
  const navigate = useNavigate()
  const { signOut, profile } = useAuth()
  const [section, setSection] = useState<StudentSection>('overview')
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

  const SECTIONS: { key: StudentSection; label: string; title: string; subtitle: string }[] = [
    { key: 'overview', label: 'Overview', title: 'Student Overview', subtitle: 'Your academic summary, announcements, and upcoming deadlines.' },
    { key: 'courses', label: 'My Courses', title: 'Enrolled Courses', subtitle: 'Access your course materials, lectures, and syllabi.' },
    { key: 'assignments', label: 'Assignments', title: 'Assignments & Exams', subtitle: 'View pending homework and submit coursework.' },
    { key: 'attendance', label: 'Attendance', title: 'Attendance Record', subtitle: 'Track your lecture attendance history.' },
    { key: 'grades', label: 'Grades & Transcript', title: 'Academic Grades', subtitle: 'View exam scores, GPAs, and term transcripts.' },
    { key: 'fees', label: 'Fee Dues', title: 'Fee Vouchers & Payments', subtitle: 'Check tuition fee invoices and payment history.' },
    { key: 'announcements', label: 'Announcements', title: 'Campus Announcements', subtitle: 'Important notices from administration and teachers.' },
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

        <nav className="dash-nav" aria-label="Student navigation">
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
                <h3>Welcome, {profile?.full_name || 'Student'}</h3>
                <p>You are currently enrolled in 5 active courses. Your current cumulative GPA is 3.82.</p>
              </div>
              <div className="dash-panel">
                <h3>Upcoming Deadlines</h3>
                <ul style={{ paddingLeft: '1.2rem', marginTop: '0.5rem', lineHeight: '1.8' }}>
                  <li>Calculus Assignment #3 (Due Dec 25)</li>
                  <li>Physics Quiz (Due Dec 18)</li>
                  <li>Fee Voucher Due (Due Jan 05)</li>
                </ul>
              </div>
            </div>
          )}

          {section === 'courses' && (
            <div className="dash-panel">
              <h3>Enrolled Courses</h3>
              <p style={{ marginTop: '0.5rem', color: 'var(--muted)' }}>Courses registered for the current semester.</p>
              <div style={{ marginTop: '1rem', overflowX: 'auto' }}>
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Course Code</th>
                      <th>Course Name</th>
                      <th>Instructor</th>
                      <th>Schedule</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>MTH-101</td>
                      <td>Advanced Calculus</td>
                      <td>Dr. Sarah Jenkins</td>
                      <td>Mon, Wed 09:00 AM</td>
                      <td>Enrolled</td>
                    </tr>
                    <tr>
                      <td>PHY-201</td>
                      <td>Mechanics & Thermodynamics</td>
                      <td>Prof. Robert Vance</td>
                      <td>Tue, Thu 11:00 AM</td>
                      <td>Enrolled</td>
                    </tr>
                    <tr>
                      <td>CSC-301</td>
                      <td>Data Structures</td>
                      <td>Dr. Alan Turing</td>
                      <td>Fri 02:00 PM</td>
                      <td>Enrolled</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'assignments' && (
            <div className="dash-panel">
              <h3>Assignments & Assessments</h3>
              <p style={{ marginTop: '0.5rem', color: 'var(--muted)' }}>Your homework assignments and submission status.</p>
              <div style={{ marginTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ padding: '1rem', background: 'var(--surface-subtle)', borderRadius: 'var(--radius-md)' }}>
                  <strong>Assignment #3: Multivariable Limits</strong>
                  <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Course: MTH-101 • Due: 25th Dec 2026 • Status: Pending Submission</p>
                </div>
                <div style={{ padding: '1rem', background: 'var(--surface-subtle)', borderRadius: 'var(--radius-md)' }}>
                  <strong>Midterm Quiz: Thermodynamics</strong>
                  <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Course: PHY-201 • Due: 18th Dec 2026 • Status: Submitted (Grade: 94%)</p>
                </div>
              </div>
            </div>
          )}

          {section === 'attendance' && (
            <div className="dash-panel">
              <h3>Attendance Record</h3>
              <p style={{ marginTop: '0.5rem', color: 'var(--muted)' }}>Your overall attendance rate is <strong>96.5%</strong>.</p>
              <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--surface-subtle)', borderRadius: 'var(--radius-md)' }}>
                <p>Present in 38 out of 39 scheduled lectures this semester.</p>
              </div>
            </div>
          )}

          {section === 'grades' && (
            <div className="dash-panel">
              <h3>Academic Grades & Transcript</h3>
              <p style={{ marginTop: '0.5rem', color: 'var(--muted)' }}>Semester performance breakdown.</p>
              <div style={{ marginTop: '1rem', overflowX: 'auto' }}>
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Course Code</th>
                      <th>Course Name</th>
                      <th>Midterm</th>
                      <th>Assignments</th>
                      <th>Final Letter</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>MTH-101</td>
                      <td>Advanced Calculus</td>
                      <td>91%</td>
                      <td>88%</td>
                      <td>A</td>
                    </tr>
                    <tr>
                      <td>PHY-201</td>
                      <td>Mechanics</td>
                      <td>94%</td>
                      <td>92%</td>
                      <td>A+</td>
                    </tr>
                    <tr>
                      <td>CSC-301</td>
                      <td>Data Structures</td>
                      <td>85%</td>
                      <td>89%</td>
                      <td>A-</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'fees' && (
            <div className="dash-panel">
              <h3>Fee Vouchers & Payment History</h3>
              <p style={{ marginTop: '0.5rem', color: 'var(--muted)' }}>Tuition and hostel fee invoices.</p>
              <div style={{ marginTop: '1rem', overflowX: 'auto' }}>
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Invoice #</th>
                      <th>Billing Period</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Due Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>INV-2026-001</td>
                      <td>Fall Semester 2026</td>
                      <td>PKR 45,000</td>
                      <td><span style={{ color: 'var(--success)' }}>Paid</span></td>
                      <td>05 Sep 2026</td>
                    </tr>
                    <tr>
                      <td>INV-2026-002</td>
                      <td>Spring Semester 2027</td>
                      <td>PKR 45,000</td>
                      <td><span style={{ color: 'var(--warning)' }}>Unpaid</span></td>
                      <td>05 Jan 2027</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'announcements' && (
            <div className="dash-panel">
              <h3>Campus Announcements</h3>
              <p style={{ marginTop: '0.5rem', color: 'var(--muted)' }}>General notices from institution administration.</p>
              <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--surface-subtle)', borderRadius: 'var(--radius-md)' }}>
                <strong>Winter Break Schedule Notice</strong>
                <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginTop: '0.25rem' }}>Posted on 10 Dec 2026 • Campus will remain closed from Dec 28 to Jan 03.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
