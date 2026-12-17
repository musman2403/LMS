import type {
  CampusQueryRecord,
  CourseRecord,
  DashboardSection,
} from '../../types/dashboard.ts'
import type { FeeModuleBundle } from '../../types/fees.ts'
import type {
  AppUserRecord,
  StudentProfileRecord,
  TeacherProfileRecord,
} from '../../types/users.ts'
import { formatMinorMoney } from '../../utils/money.ts'
import { TRANSLATIONS, type AppLanguage } from '../../utils/i18n.ts'

interface SimpleOverviewProps {
  users: AppUserRecord[]
  students: StudentProfileRecord[]
  teachers: TeacherProfileRecord[]
  courses: CourseRecord[]
  queries: CampusQueryRecord[]
  feeBundle: FeeModuleBundle
  onNavigate: (section: DashboardSection) => void
  language: AppLanguage
}

export function SimpleOverview({
  users,
  students,
  teachers,
  courses,
  queries,
  feeBundle,
  onNavigate,
  language,
}: SimpleOverviewProps) {
  const t = TRANSLATIONS[language]
  const userById = new Map(users.map((u) => [u.id, u]))
  const openQueries = queries.filter((q) => q.status !== 'resolved')

  const collectedMinor = feeBundle.invoices
    .filter((i) => i.status !== 'cancelled')
    .reduce((sum, i) => sum + i.paidMinor, 0)
  const pendingMinor = feeBundle.invoices
    .filter((i) => i.status !== 'cancelled')
    .reduce((sum, i) => sum + Math.max(0, i.totalMinor - i.paidMinor), 0)

  const unpaidInvoices = feeBundle.invoices.filter(
    (i) => i.status !== 'paid' && i.status !== 'cancelled',
  )

  return (
    <div className="dash-stack">
      <div className="dash-kpi-grid">
        <article className="dash-kpi-card">
          <span className="dash-kpi-label">{t.students_count}</span>
          <strong className="dash-kpi-value">{students.length}</strong>
          <span className="dash-kpi-meta">{t.active_enrollments}</span>
        </article>

        <article className="dash-kpi-card">
          <span className="dash-kpi-label">{t.teachers_count}</span>
          <strong className="dash-kpi-value">{teachers.length}</strong>
          <span className="dash-kpi-meta">{courses.length} {t.active_classes}</span>
        </article>

        <article className="dash-kpi-card">
          <span className="dash-kpi-label">{t.fees_collected}</span>
          <strong className="dash-kpi-value">
            {formatMinorMoney(collectedMinor, feeBundle.currencyCode)}
          </strong>
          <span className="dash-kpi-meta">{t.total_received}</span>
        </article>

        <article className="dash-kpi-card">
          <span className="dash-kpi-label">{t.pending_fees}</span>
          <strong className="dash-kpi-value">
            {formatMinorMoney(pendingMinor, feeBundle.currencyCode)}
          </strong>
          <span className="dash-kpi-meta">
            {unpaidInvoices.length} {t.unpaid_vouchers}
          </span>
        </article>
      </div>

      <div className="dash-two-col">
        <section className="dash-panel">
          <div className="dash-panel-head">
            <h3>{t.recent_students}</h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('students')}
            >
              {t.view_all}
            </button>
          </div>

          {students.length === 0 ? (
            <p className="dash-empty">{t.no_students_yet}</p>
          ) : (
            <div className="dash-mini-list">
              {students.slice(0, 4).map((sp) => (
                <div key={sp.id} className="dash-mini-row">
                  <div>
                    <strong>
                      {userById.get(sp.userId)?.fullName ?? sp.admissionNo}
                    </strong>
                    <span>
                      {sp.className}-{sp.sectionName} · {t.guardian}:{' '}
                      {sp.guardianName}
                    </span>
                  </div>
                  <span className="tier-badge">{sp.statusFlag}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="dash-panel">
          <div className="dash-panel-head">
            <h3>{t.pending_fee_vouchers}</h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('fees')}
            >
              {t.open_fees}
            </button>
          </div>

          {unpaidInvoices.length === 0 ? (
            <p className="dash-empty">{t.all_fees_paid}</p>
          ) : (
            <div className="dash-mini-list">
              {unpaidInvoices.slice(0, 4).map((inv) => {
                const sp = students.find((s) => s.id === inv.studentProfileId)
                const name = sp
                  ? (userById.get(sp.userId)?.fullName ?? sp.admissionNo)
                  : inv.invoiceNumber
                const due = Math.max(0, inv.totalMinor - inv.paidMinor)
                return (
                  <div key={inv.id} className="dash-mini-row">
                    <div>
                      <strong>{name}</strong>
                      <span>
                        {inv.invoiceNumber} · {inv.periodLabel} · {t.due}{' '}
                        {inv.dueDate}
                      </span>
                    </div>
                    <strong className="mono-num">
                      {formatMinorMoney(due, feeBundle.currencyCode)}
                    </strong>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {openQueries.length > 0 && (
        <section className="dash-panel">
          <div className="dash-panel-head">
            <h3>{t.open_queries} ({openQueries.length})</h3>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigate('queries')}
            >
              {t.view_queries}
            </button>
          </div>
          <div className="dash-mini-list">
            {openQueries.slice(0, 3).map((q) => (
              <div key={q.id} className="dash-mini-row">
                <div>
                  <strong>{q.title}</strong>
                  <span>
                    From {q.submitted_by} · {q.category}
                  </span>
                </div>
                <span className="tier-badge">{q.status.replace('_', ' ')}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
