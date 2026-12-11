import type {
  CampusQueryRecord,
  CourseRecord,
  DashboardSection,
  StudentRecord,
  TeacherRecord,
} from '../../types/dashboard.ts'

interface OverviewPanelProps {
  instituteName: string
  students: StudentRecord[]
  teachers: TeacherRecord[]
  courses: CourseRecord[]
  queries: CampusQueryRecord[]
  onNavigate: (section: DashboardSection) => void
}

export function OverviewPanel({
  instituteName,
  students,
  teachers,
  courses,
  queries,
  onNavigate,
}: OverviewPanelProps) {
  const openQueries = queries.filter((q) => q.status !== 'resolved')
  const avgAttendance =
    students.length > 0
      ? Math.round(
          students.reduce((sum, s) => sum + s.attendance_pct, 0) /
            students.length,
        )
      : 100

  return (
    <div className="dash-stack">
      <div className="dash-kpi-grid">
        <article className="dash-kpi-card">
          <span className="dash-kpi-label">Enrolled Students</span>
          <strong className="dash-kpi-value">{students.length}</strong>
          <span className="dash-kpi-meta">{avgAttendance}% avg attendance</span>
        </article>

        <article className="dash-kpi-card">
          <span className="dash-kpi-label">Active Faculty</span>
          <strong className="dash-kpi-value">{teachers.length}</strong>
          <span className="dash-kpi-meta">
            {teachers.reduce((sum, t) => sum + t.sections_count, 0)} assigned
            sections
          </span>
        </article>

        <article className="dash-kpi-card">
          <span className="dash-kpi-label">Active Courses</span>
          <strong className="dash-kpi-value">
            {courses.filter((c) => c.status === 'active').length}
          </strong>
          <span className="dash-kpi-meta">{courses.length} total catalog</span>
        </article>

        <article className="dash-kpi-card">
          <span className="dash-kpi-label">Open Campus Queries</span>
          <strong className="dash-kpi-value">{openQueries.length}</strong>
          <span className="dash-kpi-meta">
            {queries.filter((q) => q.priority === 'high' && q.status !== 'resolved').length}{' '}
            high priority
          </span>
        </article>
      </div>

      <div className="dash-two-col">
        <section className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <span className="console-kicker">RECENT ADMISSIONS</span>
              <h3>Students in {instituteName}</h3>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('students')}
            >
              Manage students
            </button>
          </div>

          {students.length === 0 ? (
            <p className="dash-empty">No students added yet.</p>
          ) : (
            <div className="dash-mini-list">
              {students.slice(0, 4).map((student) => (
                <div key={student.id} className="dash-mini-row">
                  <div>
                    <strong>{student.full_name}</strong>
                    <span>
                      {student.student_code} · {student.grade_level} ·{' '}
                      {student.program}
                    </span>
                  </div>
                  <span className="tier-badge">{student.status}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="dash-panel">
          <div className="dash-panel-head">
            <div>
              <span className="console-kicker">ACTION QUEUE</span>
              <h3>Open Campus &amp; Support Queries</h3>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('queries')}
            >
              Open query desk
            </button>
          </div>

          {openQueries.length === 0 ? (
            <p className="dash-empty">All queries are resolved.</p>
          ) : (
            <div className="dash-mini-list">
              {openQueries.slice(0, 4).map((query) => (
                <div key={query.id} className="dash-mini-row">
                  <div>
                    <strong>{query.title}</strong>
                    <span>
                      {query.query_code} · {query.submitted_by} ·{' '}
                      {query.category}
                    </span>
                  </div>
                  <span
                    className={`status-pill ${
                      query.priority === 'high'
                        ? 'status-pill-amber'
                        : 'status-pill-green'
                    }`}
                  >
                    {query.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
