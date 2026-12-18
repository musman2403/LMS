import { useState, type FormEvent } from 'react'
import {
  computeAgingBuckets,
  computeStudentBalanceMinor,
  getStudentLedgerWithRunningBalance,
} from '../../services/ledgerService.ts'
import type { FeeModuleBundle } from '../../types/fees.ts'
import type { AppUserRecord, StudentProfileRecord } from '../../types/users.ts'
import { formatMinorMoney, parseMajorToMinor } from '../../utils/money.ts'
import { DashModal } from './DashModal.tsx'
import { TRANSLATIONS, type AppLanguage } from '../../utils/i18n.ts'

interface SimpleLedgerProps {
  bundle: FeeModuleBundle
  students: StudentProfileRecord[]
  users: AppUserRecord[]
  busy: boolean
  onPostAdjustment: (params: {
    studentProfileId: string
    referenceType: 'discount' | 'late_fine' | 'refund' | 'adjustment'
    amountMinor: number
    description: string
  }) => Promise<void>
  language: AppLanguage
}

export function SimpleLedger({
  bundle,
  students,
  users,
  busy,
  onPostAdjustment,
  language,
}: SimpleLedgerProps) {
  const t = TRANSLATIONS[language]
  const [ledgerStudentId, setLedgerStudentId] = useState(students[0]?.id ?? '')
  const [adjOpen, setAdjOpen] = useState(false)
  const [adjType, setAdjType] = useState<'discount' | 'late_fine' | 'refund' | 'adjustment'>('discount')
  const [adjAmount, setAdjAmount] = useState('1000')
  const [adjDesc, setAdjDesc] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const userById = new Map(users.map((u) => [u.id, u]))
  const studentName = (spId: string) => {
    const sp = students.find((s) => s.id === spId)
    return sp ? (userById.get(sp.userId)?.fullName ?? sp.admissionNo) : spId
  }

  const activeStudentId = students.some((s) => s.id === ledgerStudentId)
    ? ledgerStudentId
    : (students[0]?.id ?? '')

  const rows = getStudentLedgerWithRunningBalance(
    bundle.ledgerEntries,
    activeStudentId,
  )
  const aging = computeAgingBuckets(bundle.invoices)

  async function handleAdjustmentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeStudentId) return
    setErrorMsg(null)
    setNotice(null)

    const amountMinor = parseMajorToMinor(adjAmount)
    if (amountMinor === null || amountMinor <= 0 || !adjDesc.trim()) {
      setErrorMsg(t.ledger_error_amount_desc)
      return
    }

    try {
      await onPostAdjustment({
        studentProfileId: activeStudentId,
        referenceType: adjType,
        amountMinor,
        description: adjDesc.trim(),
      })
      setAdjOpen(false)
      setAdjDesc('')
      setNotice(t.ledger_entry_posted)
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t.ledger_adjustment_failed)
    }
  }

  return (
    <div className="dash-stack">
      <div className="dash-kpi-grid">
        <article className="dash-kpi-card">
          <span className="dash-kpi-label">{t.ledger_not_yet_due}</span>
          <strong className="dash-kpi-value">
            {formatMinorMoney(aging.currentMinor, bundle.currencyCode)}
          </strong>
        </article>
        <article className="dash-kpi-card">
          <span className="dash-kpi-label">{t.ledger_overdue_1_30}</span>
          <strong className="dash-kpi-value">
            {formatMinorMoney(aging.days30Minor, bundle.currencyCode)}
          </strong>
        </article>
        <article className="dash-kpi-card">
          <span className="dash-kpi-label">{t.ledger_overdue_31_60}</span>
          <strong className="dash-kpi-value">
            {formatMinorMoney(aging.days60Minor, bundle.currencyCode)}
          </strong>
        </article>
        <article className="dash-kpi-card">
          <span className="dash-kpi-label">{t.ledger_overdue_61_plus}</span>
          <strong className="dash-kpi-value">
            {formatMinorMoney(aging.days90PlusMinor, bundle.currencyCode)}
          </strong>
        </article>
      </div>

      <div className="dash-toolbar">
        <select
          value={activeStudentId}
          onChange={(e) => setLedgerStudentId(e.target.value)}
          aria-label="Select student ledger"
          style={{
            padding: '9px 12px',
            borderRadius: '6px',
            border: '1px solid var(--border-strong)',
            background: 'var(--surface)',
          }}
        >
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {studentName(s.id)} ({s.admissionNo})
            </option>
          ))}
        </select>

        <div className="dash-topbar-right">
          <span className="tier-badge">
            Balance:{' '}
            {formatMinorMoney(
              computeStudentBalanceMinor(bundle.ledgerEntries, activeStudentId),
              bundle.currencyCode,
            )}
          </span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setAdjOpen(true)}
          >
            {t.ledger_post_adjustment}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => window.print()}
          >
            {t.ledger_print_statement}
          </button>
        </div>
      </div>

      {errorMsg && <div className="form-error">{errorMsg}</div>}
      {notice && <div className="auth-success">{notice}</div>}

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>{t.date}</th>
              <th>{t.ledger_reference}</th>
              <th>{t.ledger_description}</th>
              <th>{t.ledger_charge}</th>
              <th>{t.ledger_payment_credit}</th>
              <th>{t.balance}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="dash-empty-cell">
                  {t.ledger_no_entries}
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  <td className="mono-num">{row.date}</td>
                  <td>
                    <code>{row.referenceCode}</code>
                  </td>
                  <td>{row.description}</td>
                  <td className="mono-num">
                    {row.type === 'debit'
                      ? formatMinorMoney(row.amountMinor, bundle.currencyCode)
                      : '—'}
                  </td>
                  <td className="mono-num">
                    {row.type === 'credit'
                      ? formatMinorMoney(row.amountMinor, bundle.currencyCode)
                      : '—'}
                  </td>
                  <td className="mono-num">
                    {formatMinorMoney(
                      row.runningBalanceMinor,
                      bundle.currencyCode,
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <DashModal
        open={adjOpen}
        title={t.ledger_modal_title}
        subtitle={`${t.ledger_student_label} ${studentName(activeStudentId)}`}
        onClose={() => setAdjOpen(false)}
      >
        <form
          className="dash-modal-form"
          onSubmit={(e) => void handleAdjustmentSubmit(e)}
        >
          <div className="dash-form-grid">
            <label>
              <span>{t.ledger_entry_type}</span>
              <select
                value={adjType}
                onChange={(e) =>
                  setAdjType(
                    e.target.value as 'discount' | 'late_fine' | 'refund',
                  )
                }
              >
                <option value="discount">{t.discount_waiver}</option>
                <option value="late_fine">{t.ledger_late_fine}</option>
                <option value="refund">{t.ledger_refund}</option>
                <option value="adjustment">{t.ledger_adjustment}</option>
              </select>
            </label>
            <label>
              <span>{t.ledger_amount_label.replace('{0}', bundle.currencyCode)}</span>
              <input
                type="text"
                value={adjAmount}
                onChange={(e) => setAdjAmount(e.target.value)}
              />
            </label>
          </div>
          <label>
            <span>{t.ledger_reason_label}</span>
            <input
              type="text"
              value={adjDesc}
              onChange={(e) => setAdjDesc(e.target.value)}
              placeholder={t.ledger_reason_placeholder}
            />
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setAdjOpen(false)}
            >
              {t.cancel}
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {t.ledger_post_entry}
            </button>
          </div>
        </form>
      </DashModal>
    </div>
  )
}
