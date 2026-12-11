import { useState, type FormEvent } from 'react'
import type {
  CourseRecord,
  CourseStatus,
  TeacherRecord,
} from '../../types/dashboard.ts'

interface CoursesPanelProps {
  courses: CourseRecord[]
  teachers: TeacherRecord[]
  busy: boolean
  onAddCourse: (payload: Omit<CourseRecord, 'id'>) => Promise<void>
  onUpdateStatus: (id: string, status: CourseStatus) => Promise<void>
}

export function CoursesPanel({
  courses,
  teachers,
  busy,
  onAddCourse,
  onUpdateStatus,
}: CoursesPanelProps) {
  const [showForm, setShowForm] = useState(false)
  const [courseCode, setCourseCode] = useState('')
  const [title, setTitle] = useState('')
  const [department, setDepartment] = useState('Applied Sciences')
  const [teacherId, setTeacherId] = useState('')
  const [term, setTerm] = useState('Fall 2026')
  const [formError, setFormError] = useState<string | null>(null)

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!courseCode.trim() || !title.trim()) {
      setFormError('Course code and title are required.')
      return
    }
    setFormError(null)
    const matchedTeacher = teachers.find((t) => t.id === teacherId) ?? null
    await onAddCourse({
      course_code: courseCode.trim().toUpperCase(),
      title: title.trim(),
      department: department.trim() || 'General Studies',
      teacher_id: matchedTeacher?.id ?? null,
      teacher_name: matchedTeacher?.full_name ?? 'Unassigned',
      term: term.trim() || 'Fall 2026',
      enrolled_count: 0,
      status: 'active',
    })
    setCourseCode('')
    setTitle('')
    setShowForm(false)
  }

  return (
    <div className="dash-stack">
      <div className="dash-toolbar">
        <p className="dash-toolbar-note">
          Manage active classes, faculty assignments, and term status.
        </p>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setShowForm((prev) => !prev)}
        >
          {showForm ? 'Close form' : '+ Create course'}
        </button>
      </div>

      {showForm && (
        <form className="dash-inline-form" onSubmit={handleCreate}>
          {formError && <div className="form-error">{formError}</div>}
          <div className="dash-form-grid">
            <label>
              <span>Course code</span>
              <input
                type="text"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="e.g. MATH-204"
              />
            </label>
            <label>
              <span>Course title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Linear Algebra & Applications"
              />
            </label>
            <label>
              <span>Department</span>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </label>
            <label>
              <span>Assigned teacher</span>
              <select
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
              >
                <option value="">Unassigned</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.full_name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Academic term</span>
              <input
                type="text"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
              />
            </label>
          </div>
          <div className="dash-form-actions">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={busy}
            >
              {busy ? 'Creating...' : 'Save course'}
            </button>
          </div>
        </form>
      )}

      <div className="dash-cards-grid">
        {courses.map((course) => (
          <article key={course.id} className="dash-course-card">
            <div className="dash-panel-head">
              <code>{course.course_code}</code>
              <select
                aria-label={`Status for ${course.title}`}
                value={course.status}
                disabled={busy}
                onChange={(e) =>
                  void onUpdateStatus(
                    course.id,
                    e.target.value as CourseStatus,
                  )
                }
              >
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
            <h3>{course.title}</h3>
            <p className="table-sub">
              {course.department} · {course.term}
            </p>
            <div className="dash-course-meta">
              <span>Instructor: {course.teacher_name}</span>
              <span className="mono-num">{course.enrolled_count} seats</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
