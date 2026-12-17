import { useState, type FormEvent } from 'react'
import type { CourseRecord, CourseStatus } from '../../types/dashboard.ts'
import type { AppUserRecord, TeacherProfileRecord } from '../../types/users.ts'
import { TRANSLATIONS, type AppLanguage } from '../../utils/i18n.ts'
import { DashModal } from './DashModal.tsx'

interface SimpleCoursesProps {
  courses: CourseRecord[]
  teachers: TeacherProfileRecord[]
  users: AppUserRecord[]
  busy: boolean
  onAddCourse: (payload: Omit<CourseRecord, 'id'>) => Promise<void>
  onUpdateStatus: (id: string, status: CourseStatus) => Promise<void>
  language: AppLanguage
}

export function SimpleCourses({
  courses,
  teachers,
  users,
  busy,
  onAddCourse,
  onUpdateStatus,
  language,
}: SimpleCoursesProps) {
  const t = TRANSLATIONS[language]
  const [addOpen, setAddOpen] = useState(false)
  const [courseCode, setCourseCode] = useState('')
  const [title, setTitle] = useState('')
  const [department, setDepartment] = useState('Applied Sciences')
  const [teacherProfileId, setTeacherProfileId] = useState('')
  const [term, setTerm] = useState('Fall 2026')
  const [formErr, setFormErr] = useState<string | null>(null)

  const userById = new Map(users.map((u) => [u.id, u]))

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!courseCode.trim() || !title.trim()) {
      setFormErr('Course code and title are required.')
      return
    }
    setFormErr(null)
    const chosenTeacher = teachers.find((t) => t.id === teacherProfileId)
    const teacherName = chosenTeacher
      ? (userById.get(chosenTeacher.userId)?.fullName ?? chosenTeacher.employeeId)
      : t.unassigned

    await onAddCourse({
      course_code: courseCode.trim().toUpperCase(),
      title: title.trim(),
      department: department.trim() || 'General Studies',
      teacher_id: null,
      teacher_name: teacherName,
      term: term.trim() || 'Fall 2026',
      enrolled_count: 0,
      status: 'active',
    })
    setCourseCode('')
    setTitle('')
    setAddOpen(false)
  }

  return (
    <div className="dash-stack">
      <div className="dash-toolbar">
        <p className="dash-toolbar-note">
          {t.courses_sub}
        </p>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setAddOpen(true)}
        >
          + {t.add_class}
        </button>
      </div>

      <div className="dash-cards-grid">
        {courses.map((course) => (
          <article key={course.id} className="dash-course-card">
            <div className="dash-panel-head">
              <code>{course.course_code}</code>
              <select
                aria-label={`${t.status} for ${course.title}`}
                value={course.status}
                disabled={busy}
                onChange={(e) =>
                  void onUpdateStatus(
                    course.id,
                    e.target.value as CourseStatus,
                  )
                }
              >
                <option value="active">{t.active}</option>
                <option value="draft">{t.draft}</option>
                <option value="archived">{t.archived}</option>
              </select>
            </div>
            <h3>{course.title}</h3>
            <p className="table-sub">
              {course.department} · {course.term}
            </p>
            <div className="dash-course-meta">
              <span>{t.teacher}: {course.teacher_name}</span>
              <span className="mono-num">{t.enrolled_students.replace('{0}', course.enrolled_count.toString())}</span>
            </div>
          </article>
        ))}
      </div>

      <DashModal
        open={addOpen}
        title={t.add_class}
        subtitle={t.courses_sub}
        onClose={() => setAddOpen(false)}
      >
        <form
          className="dash-modal-form"
          onSubmit={(e) => void handleCreate(e)}
        >
          {formErr && <div className="form-error">{formErr}</div>}
          <div className="dash-form-grid">
            <label>
              <span>{t.course_code}</span>
              <input
                type="text"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="e.g. MATH-204"
              />
            </label>
            <label>
              <span>{t.course_title}</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Linear Algebra"
              />
            </label>
            <label>
              <span>{t.department}</span>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </label>
            <label>
              <span>{t.assigned_teacher}</span>
              <select
                value={teacherProfileId}
                onChange={(e) => setTeacherProfileId(e.target.value)}
              >
                <option value="">{t.unassigned}</option>
                {teachers.map((tp) => (
                  <option key={tp.id} value={tp.id}>
                    {userById.get(tp.userId)?.fullName ?? tp.employeeId}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            <span>{t.academic_term}</span>
            <input
              type="text"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
            />
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setAddOpen(false)}
            >
              {t.cancel}
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {t.save_class}
            </button>
          </div>
        </form>
      </DashModal>
    </div>
  )
}
