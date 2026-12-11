import { useState, type FormEvent } from 'react'
import type { TeacherRecord, TeacherStatus } from '../../types/dashboard.ts'

interface TeachersPanelProps {
  teachers: TeacherRecord[]
  busy: boolean
  onAddTeacher: (payload: Omit<TeacherRecord, 'id'>) => Promise<void>
  onUpdateStatus: (id: string, status: TeacherStatus) => Promise<void>
}

export function TeachersPanel({
  teachers,
  busy,
  onAddTeacher,
  onUpdateStatus,
}: TeachersPanelProps) {
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [department, setDepartment] = useState('Mathematics & Sciences')
  const [sectionsCount, setSectionsCount] = useState(3)
  const [formError, setFormError] = useState<string | null>(null)

  const filtered = teachers.filter((teacher) => {
    const q = search.trim().toLowerCase()
    return (
      !q ||
      teacher.full_name.toLowerCase().includes(q) ||
      teacher.department.toLowerCase().includes(q) ||
      teacher.faculty_code.toLowerCase().includes(q)
    )
  })

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!fullName.trim() || !email.trim()) {
      setFormError('Faculty name and email are required.')
      return
    }
    setFormError(null)
    await onAddTeacher({
      faculty_code: `FAC-${Math.floor(240 + Math.random() * 700)}`,
      full_name: fullName.trim(),
      email: email.trim(),
      department: department.trim() || 'General Faculty',
      sections_count: Math.max(0, sectionsCount),
      status: 'on_duty',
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
            placeholder="Search faculty name, code, or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setShowForm((prev) => !prev)}
        >
          {showForm ? 'Close form' : '+ Add teacher'}
        </button>
      </div>

      {showForm && (
        <form className="dash-inline-form" onSubmit={handleCreate}>
          {formError && <div className="form-error">{formError}</div>}
          <div className="dash-form-grid">
            <label>
              <span>Faculty full name</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Nadia Mansoor"
              />
            </label>
            <label>
              <span>Faculty email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="n.mansoor@school.edu"
              />
            </label>
            <label>
              <span>Department</span>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Computer Science"
              />
            </label>
            <label>
              <span>Assigned sections</span>
              <input
                type="number"
                min={0}
                max={12}
                value={sectionsCount}
                onChange={(e) => setSectionsCount(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="dash-form-actions">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={busy}
            >
              {busy ? 'Saving...' : 'Save teacher'}
            </button>
          </div>
        </form>
      )}

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Faculty Member</th>
              <th>Department</th>
              <th>Sections</th>
              <th>Availability</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="dash-empty-cell">
                  No teachers match your search.
                </td>
              </tr>
            ) : (
              filtered.map((teacher) => (
                <tr key={teacher.id}>
                  <td>
                    <code>{teacher.faculty_code}</code>
                  </td>
                  <td>
                    <strong>{teacher.full_name}</strong>
                    <span className="table-sub">{teacher.email}</span>
                  </td>
                  <td>{teacher.department}</td>
                  <td className="mono-num">{teacher.sections_count}</td>
                  <td>
                    <select
                      aria-label={`Availability for ${teacher.full_name}`}
                      value={teacher.status}
                      disabled={busy}
                      onChange={(e) =>
                        void onUpdateStatus(
                          teacher.id,
                          e.target.value as TeacherStatus,
                        )
                      }
                    >
                      <option value="on_duty">On duty</option>
                      <option value="lab_hours">Lab hours</option>
                      <option value="on_leave">On leave</option>
                    </select>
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
