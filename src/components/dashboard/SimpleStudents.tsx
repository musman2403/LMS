import { useState, type FormEvent } from 'react'
import { computeStudentBalanceMinor } from '../../services/ledgerService.ts'
import type { FeeModuleBundle } from '../../types/fees.ts'
import type {
  AppUserRecord,
  StudentProfileRecord,
} from '../../types/users.ts'
import { formatMinorMoney } from '../../utils/money.ts'
import { TRANSLATIONS, type AppLanguage } from '../../utils/i18n.ts'
import { DashModal } from './DashModal.tsx'

interface SimpleStudentsProps {
  users: AppUserRecord[]
  students: StudentProfileRecord[]
  feeBundle: FeeModuleBundle
  busy: boolean
  onAddStudent: (
    user: AppUserRecord,
    profile: StudentProfileRecord,
  ) => void
  onUpdateStatus: (
    id: string,
    statusFlag: StudentProfileRecord['statusFlag'],
  ) => void
  language: AppLanguage
}

export function SimpleStudents({
  users,
  students,
  feeBundle,
  busy,
  onAddStudent,
  onUpdateStatus,
  language,
}: SimpleStudentsProps) {
  const t = TRANSLATIONS[language]
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('all')
  const [addOpen, setAddOpen] = useState(false)
  const [detailId, setDetailId] = useState<string | null>(null)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [className, setClassName] = useState('Grade 10')
  const [sectionName, setSectionName] = useState('A')
  const [guardianName, setGuardianName] = useState('')
  const [guardianPhone, setGuardianPhone] = useState('')
  const [guardianCnic, setGuardianCnic] = useState('')
  const [formErr, setFormErr] = useState<string | null>(null)

  const userById = new Map(users.map((u) => [u.id, u]))
  const selectedStudent = students.find((s) => s.id === detailId) ?? null

  const filtered = students.filter((sp) => {
    const u = userById.get(sp.userId)
    const q = search.trim().toLowerCase()
    const matchesSearch =
      !q ||
      (u?.fullName ?? '').toLowerCase().includes(q) ||
      sp.admissionNo.toLowerCase().includes(q) ||
      sp.guardianName.toLowerCase().includes(q)
    const matchesClass = classFilter === 'all' || sp.className === classFilter
    return matchesSearch && matchesClass
  })

  function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      !fullName.trim() ||
      !email.trim() ||
      !guardianName.trim() ||
      !guardianPhone.trim()
    ) {
      setFormErr(
        'Please enter student name, email, guardian name, and phone.',
      )
      return
    }
    setFormErr(null)
    const userId = `usr-stu-${Date.now()}`
    const profileId = `sp-${Date.now()}`
    const admNo = `ADM-2026-${Math.floor(5300 + Math.random() * 4000)}`

    onAddStudent(
      {
        id: userId,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: guardianPhone.trim(),
        role: 'student',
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
        admissionNo: admNo,
        className,
        sectionName,
        admissionDate: new Date().toISOString().slice(0, 10),
        dateOfBirth: '2010-06-15',
        gender: 'Female',
        address: 'Registered with campus',
        guardianName: guardianName.trim(),
        guardianRelation: 'Parent',
        guardianPhone: guardianPhone.trim(),
        guardianEmail: '',
        guardianCnic: guardianCnic.trim(),
        emergencyContact: guardianPhone.trim(),
        previousSchool: 'On file',
        documents: ['Admission Form.pdf'],
        enrollmentHistory: [`2026-27: ${className}-${sectionName}`],
        statusFlag: 'new',
        attendancePct: 100,
        averageGrade: 'A',
      },
    )

    setFullName('')
    setEmail('')
    setGuardianName('')
    setGuardianPhone('')
    setGuardianCnic('')
    setAddOpen(false)
  }

  return (
    <div className="dash-stack">
      <div className="dash-toolbar">
        <div className="dash-filters">
          <input
            type="search"
            className="dash-search"
            placeholder={t.search_students_placeholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label={t.all_classes}
          >
            <option value="all">{t.all_classes}</option>
            <option value="Grade 9">Grade 9</option>
            <option value="Grade 10">Grade 10</option>
            <option value="Grade 11">Grade 11</option>
            <option value="Grade 12">Grade 12</option>
          </select>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setAddOpen(true)}
        >
          + {t.add_student}
        </button>
      </div>

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>{t.admission_no}</th>
              <th>{t.student}</th>
              <th>{t.class}</th>
              <th>{t.guardian}</th>
              <th>{t.fee_balance}</th>
              <th>{t.status}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="dash-empty-cell">
                  {t.no_students_match}
                </td>
              </tr>
            ) : (
              filtered.map((sp) => {
                const u = userById.get(sp.userId)
                const balMinor = computeStudentBalanceMinor(
                  feeBundle.ledgerEntries,
                  sp.id,
                )
                return (
                  <tr key={sp.id}>
                    <td>
                      <code>{sp.admissionNo}</code>
                    </td>
                    <td>
                      <strong>{u?.fullName ?? t.student}</strong>
                      <span className="table-sub">{u?.email}</span>
                    </td>
                    <td>
                      {sp.className}-{sp.sectionName}
                    </td>
                    <td>
                      <span>{sp.guardianName}</span>
                      <span className="table-sub">{sp.guardianPhone}</span>
                    </td>
                    <td className="mono-num">
                      {formatMinorMoney(balMinor, feeBundle.currencyCode)}
                    </td>
                    <td>
                      <select
                        aria-label={`${t.status} for ${u?.fullName ?? sp.admissionNo}`}
                        value={sp.statusFlag}
                        disabled={busy}
                        onChange={(e) =>
                          onUpdateStatus(
                            sp.id,
                            e.target
                              .value as StudentProfileRecord['statusFlag'],
                          )
                        }
                      >
                        <option value="new">{t.new}</option>
                        <option value="active">{t.active}</option>
                        <option value="withdrawn">{t.withdrawn}</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setDetailId(sp.id)}
                      >
                        {t.details}
                      </button>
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
        title={t.add_new_student}
        subtitle={t.add_student_sub}
        onClose={() => setAddOpen(false)}
      >
        <form className="dash-modal-form" onSubmit={handleCreate}>
          {formErr && <div className="form-error">{formErr}</div>}
          <div className="dash-form-grid">
            <label>
              <span>{t.student_full_name}</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Maryam Nawaz"
              />
            </label>
            <label>
              <span>{t.student_email}</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="maryam@school.edu"
              />
            </label>
            <label>
              <span>{t.class}</span>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
              >
                <option>Grade 9</option>
                <option>Grade 10</option>
                <option>Grade 11</option>
                <option>Grade 12</option>
              </select>
            </label>
            <label>
              <span>{t.section}</span>
              <select
                value={sectionName}
                onChange={(e) => setSectionName(e.target.value)}
              >
                <option>A</option>
                <option>B</option>
                <option>C</option>
              </select>
            </label>
            <label>
              <span>{t.guardian_name}</span>
              <input
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder="Parent full name"
              />
            </label>
            <label>
              <span>{t.guardian_phone}</span>
              <input
                type="text"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="+92-300-0000000"
              />
            </label>
          </div>
          <label>
            <span>{t.guardian_cnic}</span>
            <input
              type="text"
              value={guardianCnic}
              onChange={(e) => setGuardianCnic(e.target.value)}
              placeholder="35202-0000000-1"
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
              {t.save_student}
            </button>
          </div>
        </form>
      </DashModal>

      <DashModal
        open={Boolean(selectedStudent)}
        title={
          selectedStudent
            ? (userById.get(selectedStudent.userId)?.fullName ??
              t.student_profile)
            : t.student_profile
        }
        subtitle={
          selectedStudent
            ? `${selectedStudent.admissionNo} · ${selectedStudent.className}-${selectedStudent.sectionName}`
            : undefined
        }
        onClose={() => setDetailId(null)}
      >
        {selectedStudent && (
          <dl className="auth-meta-list dash-settings-list">
            <div>
              <dt>{t.admission_date_attendance}</dt>
              <dd>
                {selectedStudent.admissionDate} · {selectedStudent.attendancePct}%
                {t.attendance}
              </dd>
            </div>
            <div>
              <dt>{t.guardian}</dt>
              <dd>
                {selectedStudent.guardianName} (
                {selectedStudent.guardianRelation}) ·{' '}
                {selectedStudent.guardianPhone}
                {selectedStudent.guardianCnic
                  ? ` · CNIC ${selectedStudent.guardianCnic}`
                  : ''}
              </dd>
            </div>
            <div>
              <dt>{t.address}</dt>
              <dd>{selectedStudent.address}</dd>
            </div>
            <div>
              <dt>{t.enrollment_history}</dt>
              <dd>{selectedStudent.enrollmentHistory.join(' → ')}</dd>
            </div>
            <div>
              <dt>{t.documents}</dt>
              <dd>
                {selectedStudent.documents.length > 0
                  ? selectedStudent.documents.join(', ')
                  : t.none_uploaded}
              </dd>
            </div>
          </dl>
        )}
      </DashModal>
    </div>
  )
}
