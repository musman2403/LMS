import { useState, type FormEvent } from 'react'
import type { StudentRecord, StudentStatus } from '../../types/dashboard.ts'

interface StudentsPanelProps {
  students: StudentRecord[]
  busy: boolean
  onAddStudent: (payload: Omit<StudentRecord, 'id'>) => Promise<void>
  onUpdateStatus: (id: string, status: StudentStatus) => Promise<void>
  onDeleteStudent: (id: string) => Promise<void>
}

export function StudentsPanel({
  students,
  busy,
  onAddStudent,
  onUpdateStatus,
  onDeleteStudent,
}: StudentsPanelProps) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | StudentStatus>('all')
  const [showForm, setShowForm] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [gradeLevel, setGradeLevel] = useState('Grade 10')
  const [program, setProgram] = useState('General Studies')
  const [formError, setFormError] = useState<string | null>(null)

  const filtered = students.filter((student) => {
    const matchesStatus =
      statusFilter === 'all' || student.status === statusFilter
    const q = search.trim().toLowerCase()
    const matchesQuery =
      !q ||
      student.full_name.toLowerCase().includes(q) ||
      student.student_code.toLowerCase().includes(q) ||
      student.program.toLowerCase().includes(q)
    return matchesStatus && matchesQuery
  })

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!fullName.trim() || !email.trim()) {
      setFormError('Student name and email are required.')
      return
    }
    setFormError(null)
    const code = `STU-${Math.floor(4900 + Math.random() * 5000)}`
    await onAddStudent({
      student_code: code,
      full_name: fullName.trim(),
      email: email.trim(),
      grade_level: gradeLevel,
      program: program.trim() || 'General Studies',
      attendance_pct: 100,
      status: 'enrolled',
    })
    setFullName('')
    setEmail('')
    setShowForm(false)
  }

  return (
    <div className="dash-stack">
      <div className="dash-toolbar">
        <div className="dash-filters">
          <input
            type="search"
            className="dash-search"
            placeholder="Search student name, ID, or program..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | StudentStatus)
            }
            aria-label="Filter students by status"
          >
            <option value="all">All statuses</option>
            <option value="enrolled">Enrolled</option>
            <option value="honors">Honors</option>
            <option value="leave">On leave</option>
          </select>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setShowForm((prev) => !prev)}
        >
          {showForm ? 'Close form' : '+ Enroll student'}
        </button>
      </div>

      {showForm && (
        <form className="dash-inline-form" onSubmit={handleCreate}>
          {formError && <div className="form-error">{formError}</div>}
          <div className="dash-form-grid">
            <label>
              <span>Full name</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Bilal Ahmed"
              />
            </label>
            <label>
              <span>Student email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="bilal@school.edu"
              />
            </label>
            <label>
              <span>Grade / cohort</span>
              <select
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
              >
                <option>Grade 9</option>
                <option>Grade 10</option>
                <option>Grade 11</option>
                <option>Grade 12</option>
                <option>Undergraduate Year 1</option>
              </select>
            </label>
            <label>
              <span>Academic track</span>
              <input
                type="text"
                value={program}
                onChange={(e) => setProgram(e.target.value)}
                placeholder="Applied Sciences"
              />
            </label>
          </div>
          <div className="dash-form-actions">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={busy}
            >
              {busy ? 'Saving...' : 'Save student'}
            </button>
          </div>
        </form>
      )}

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Student</th>
              <th>Cohort &amp; Track</th>
              <th>Attendance</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="dash-empty-cell">
                  No students match your current filter.
                </td>
              </tr>
            ) : (
              filtered.map((student) => (
                <tr key={student.id}>
                  <td>
                    <code>{student.student_code}</code>
                  </td>
                  <td>
                    <strong>{student.full_name}</strong>
                    <span className="table-sub">{student.email}</span>
                  </td>
                  <td>
                    <span>{student.grade_level}</span>
                    <span className="table-sub">{student.program}</span>
                  </td>
                  <td className="mono-num">{student.attendance_pct}%</td>
                  <td>
                    <select
                      aria-label={`Status for ${student.full_name}`}
                      value={student.status}
                      disabled={busy}
                      onChange={(e) =>
                        void onUpdateStatus(
                          student.id,
                          e.target.value as StudentStatus,
                        )
                      }
                    >
                      <option value="enrolled">Enrolled</option>
                      <option value="honors">Honors</option>
                      <option value="leave">On leave</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-link-danger"
                      disabled={busy}
                      onClick={() => void onDeleteStudent(student.id)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
