import { useState, type FormEvent } from 'react'
import type {
  AppUserRecord,
  TeacherProfileRecord,
} from '../../types/users.ts'
import { TRANSLATIONS, type AppLanguage } from '../../utils/i18n.ts'
import { DashModal } from './DashModal.tsx'

interface SimpleTeachersProps {
  users: AppUserRecord[]
  teachers: TeacherProfileRecord[]
  busy: boolean
  onAddTeacher: (
    user: AppUserRecord,
    profile: TeacherProfileRecord,
  ) => void
  onUpdateStatus: (
    id: string,
    dutyStatus: TeacherProfileRecord['dutyStatus'],
  ) => void
  language: AppLanguage
}

export function SimpleTeachers({
  users,
  teachers,
  busy,
  onAddTeacher,
  onUpdateStatus,
  language,
}: SimpleTeachersProps) {
  const t = TRANSLATIONS[language]
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [department, setDepartment] = useState('Mathematics & Sciences')
  const [qualifications, setQualifications] = useState('M.Sc / B.Ed')
  const [subjectsText, setSubjectsText] = useState('')
  const [formErr, setFormErr] = useState<string | null>(null)

  const userById = new Map(users.map((u) => [u.id, u]))

  const filtered = teachers.filter((tp) => {
    const u = userById.get(tp.userId)
    const q = search.trim().toLowerCase()
    return (
      !q ||
      (u?.fullName ?? '').toLowerCase().includes(q) ||
      tp.department.toLowerCase().includes(q) ||
      tp.employeeId.toLowerCase().includes(q)
    )
  })

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!fullName.trim() || !email.trim()) {
      setFormErr('Teacher name and email are required.')
      return
    }
    setFormErr(null)
    const userId = `usr-tch-${Date.now()}`
    const profileId = `tp-${Date.now()}`
    const subjects = subjectsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    onAddTeacher(
      {
        id: userId,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || '+92-300-0000000',
        role: 'teacher',
        status: 'active',
        forcePasswordReset: true,
        twoFactorEnabled: false,
        lastLoginAt: null,
        activeSessions: 0,
        notificationPrefs: { email: true, sms: false, whatsapp: true },
      },
      {
        id: profileId,
        userId,
        employeeId: `EMP-${Math.floor(250 + Math.random() * 700)}`,
        department: department.trim() || 'General Faculty',
        qualifications: qualifications.trim() || 'Graduate',
        joiningDate: new Date().toISOString().slice(0, 10),
        subjects: subjects.length > 0 ? subjects : ['Core Curriculum'],
        assignedSections: ['Grade 10-A'],
        documents: ['Contract.pdf'],
        dutyStatus: 'on_duty',
      },
    )

    setFullName('')
    setEmail('')
    setPhone('')
    setSubjectsText('')
    setAddOpen(false)
  }

  return (
    <div className="dash-stack">
      <div className="dash-toolbar">
        <input
          type="search"
          className="dash-search"
          placeholder={t.search_teachers_placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setAddOpen(true)}
        >
          + {t.add_teacher}
        </button>
      </div>

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>{t.faculty_code}</th>
              <th>{t.faculty}</th>
              <th>{t.department}</th>
              <th>{t.subjects_list || 'Subjects'}</th>
              <th>{t.status}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="dash-empty-cell">
                  {t.no_teachers_match}
                </td>
              </tr>
            ) : (
              filtered.map((tp) => {
                const u = userById.get(tp.userId)
                return (
                  <tr key={tp.id}>
                    <td>
                      <code>{tp.employeeId}</code>
                    </td>
                    <td>
                      <strong>{u?.fullName ?? t.faculty}</strong>
                      <span className="table-sub">{u?.email}</span>
                    </td>
                    <td>
                      <span>{tp.department}</span>
                      <span className="table-sub">{tp.qualifications}</span>
                    </td>
                    <td>{tp.subjects.join(', ')}</td>
                    <td>
                      <select
                        aria-label={`${t.status} for ${u?.fullName ?? tp.employeeId}`}
                        value={tp.dutyStatus}
                        disabled={busy}
                        onChange={(e) =>
                          onUpdateStatus(
                            tp.id,
                            e.target.value as TeacherProfileRecord['dutyStatus'],
                          )
                        }
                      >
                        <option value="on_duty">{t.on_duty}</option>
                        <option value="lab_hours">{t.lab_hours}</option>
                        <option value="on_leave">{t.on_leave}</option>
                      </select>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <DashModal
        open={addOpen}
        title={t.add_new_teacher}
        subtitle={t.add_teacher_sub}
        onClose={() => setAddOpen(false)}
      >
        <form className="dash-modal-form" onSubmit={handleCreate}>
          {formErr && <div className="form-error">{formErr}</div>}
          <div className="dash-form-grid">
            <label>
              <span>{t.faculty_full_name}</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Nadia Mansoor"
              />
            </label>
            <label>
              <span>{t.faculty_email}</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nadia@school.edu"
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
              <span>{t.faculty_phone}</span>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92-300-0000000"
              />
            </label>
          </div>
          <label>
            <span>{t.qualifications || 'Qualifications'}</span>
            <input
              type="text"
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
            />
          </label>
          <label>
            <span>{t.subjects_comma || 'Subjects (comma separated)'}</span>
            <input
              type="text"
              value={subjectsText}
              onChange={(e) => setSubjectsText(e.target.value)}
              placeholder="e.g. Algebra, Calculus"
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
              {t.save_teacher}
            </button>
          </div>
        </form>
      </DashModal>
    </div>
  )
}
