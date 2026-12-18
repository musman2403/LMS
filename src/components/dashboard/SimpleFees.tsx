import { useState, type FormEvent } from 'react'
import { calculatePlanLineSummary } from '../../services/ledgerService.ts'
import type {
  FeeInvoice,
  FeeModuleBundle,
  PaymentMethod,
  StudentFeePlan,
} from '../../types/fees.ts'
import type { AppUserRecord, StudentProfileRecord } from '../../types/users.ts'
import { formatMinorMoney, parseMajorToMinor } from '../../utils/money.ts'
import { TRANSLATIONS, type AppLanguage } from '../../utils/i18n.ts'
import { DashModal } from './DashModal.tsx'

type SimpleFeeTab = 'invoices' | 'plans'

interface SimpleFeesProps {
  bundle: FeeModuleBundle
  students: StudentProfileRecord[]
  users: AppUserRecord[]
  actorName: string
  busy: boolean
  onSaveStudentPlan: (plan: StudentFeePlan) => Promise<void>
  onIssueInvoices: (params: {
    targets: { studentProfileId: string; plan: StudentFeePlan }[]
    periodLabel: string
    dueDate: string
  }) => Promise<string | null>
  onPostPayment: (params: {
    studentProfileId: string
    amountMinor: number
    method: PaymentMethod
    referenceNo: string
    idempotencyKey: string
    selectedInvoiceIds: string[]
  }) => Promise<string | null>
  onReversePayment: (paymentId: string) => Promise<string | null>
  language: AppLanguage
}

export function SimpleFees({
  bundle,
  students,
  users,
  actorName,
  busy,
  onSaveStudentPlan,
  onIssueInvoices,
  onPostPayment,
  onReversePayment,
  language,
}: SimpleFeesProps) {
  const t = TRANSLATIONS[language]
  const [tab, setTab] = useState<SimpleFeeTab>('invoices')
  const [notice, setNotice] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [genOpen, setGenOpen] = useState(false)
  const [periodLabel, setPeriodLabel] = useState(
    bundle.periods.find((p) => !p.isLocked)?.label ?? 'December 2026',
  )
  const [dueDate, setDueDate] = useState('2026-12-20')
  const [classFilter, setClassFilter] = useState('all')

  const [payInvoice, setPayInvoice] = useState<FeeInvoice | null>(null)
  const [payAmountMajor, setPayAmountMajor] = useState('')
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash')
  const [payRef, setPayRef] = useState('')

  const [editPlanStudentId, setEditPlanStudentId] = useState<string | null>(null)
  const [discountType, setDiscountType] = useState<'none' | 'percent' | 'fixed'>('percent')
  const [discountValue, setDiscountValue] = useState('20')
  const [discountTag, setDiscountTag] = useState<'scholarship' | 'sibling' | 'waiver' | 'none'>('none')
  const [overrideReason, setOverrideReason] = useState('')

  const userById = new Map(users.map((u) => [u.id, u]))
  const studentName = (spId: string) => {
    const sp = students.find((s) => s.id === spId)
    return sp ? (userById.get(sp.userId)?.fullName ?? sp.admissionNo) : spId
  }

  const totalInvoicedMinor = bundle.invoices
    .filter((i) => i.status !== 'cancelled')
    .reduce((s, i) => s + i.totalMinor, 0)
  const totalCollectedMinor = bundle.invoices
    .filter((i) => i.status !== 'cancelled')
    .reduce((s, i) => s + i.paidMinor, 0)
  const totalPendingMinor = Math.max(0, totalInvoicedMinor - totalCollectedMinor)

  function openPaymentModal(invoice: FeeInvoice) {
    const dueMinor = Math.max(0, invoice.totalMinor - invoice.paidMinor)
    setPayInvoice(invoice)
    setPayAmountMajor(String(dueMinor / 100))
    setPayMethod('cash')
    setPayRef('')
    setErrorMsg(null)
  }

  async function handleIssueSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMsg(null)
    setNotice(null)

    const eligible = students.filter(
      (s) => classFilter === 'all' || s.className === classFilter,
    )
    if (eligible.length === 0) {
      setErrorMsg('No matching students to bill.')
      return
    }

    const fallbackStruct = bundle.feeStructures[0]
    const defaultLines = fallbackStruct
      ? fallbackStruct.lines.map((l) => ({
          feeHeadId: l.feeHeadId,
          headName: l.headName,
          baseAmountMinor: l.amountMinor,
          customAmountMinor: l.amountMinor,
          discountType: 'none' as const,
          discountValue: 0,
          discountTag: 'none' as const,
        }))
      : bundle.feeHeads.slice(0, 1).map((h) => ({
          feeHeadId: h.id,
          headName: h.name,
          baseAmountMinor: h.defaultAmountMinor,
          customAmountMinor: h.defaultAmountMinor,
          discountType: 'none' as const,
          discountValue: 0,
          discountTag: 'none' as const,
        }))

    const targets = eligible.map((s) => ({
      studentProfileId: s.id,
      plan:
        bundle.studentPlans.find((p) => p.studentProfileId === s.id) ??
        ({
          id: `temp-${s.id}`,
          studentProfileId: s.id,
          structureId: fallbackStruct?.id ?? '',
          structureName: fallbackStruct?.name ?? 'Standard Plan',
          overrideReason: 'Standard fee plan',
          approvedBy: actorName,
          effectiveFrom: new Date().toISOString().slice(0, 10),
          effectiveTo: '2027-06-30',
          installmentsCount: 1,
          lines: defaultLines,
        } satisfies StudentFeePlan),
    }))

    try {
      const msg = await onIssueInvoices({ targets, periodLabel, dueDate })
      setGenOpen(false)
      if (msg) setNotice(msg)
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to issue invoices.')
    }
  }

  async function handlePaymentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!payInvoice) return
    setErrorMsg(null)
    setNotice(null)

    const amountMinor = parseMajorToMinor(payAmountMajor)
    if (amountMinor === null || amountMinor <= 0) {
      setErrorMsg('Enter a valid positive payment amount.')
      return
    }

    try {
      const msg = await onPostPayment({
        studentProfileId: payInvoice.studentProfileId,
        amountMinor,
        method: payMethod,
        referenceNo: payRef,
        idempotencyKey: `pay-${payInvoice.id}-${Date.now()}`,
        selectedInvoiceIds: [payInvoice.id],
      })
      setPayInvoice(null)
      if (msg) setNotice(msg)
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Payment failed.')
    }
  }

  async function handleSavePlanSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editPlanStudentId) return
    setErrorMsg(null)
    setNotice(null)
    if (!overrideReason.trim()) {
      setErrorMsg('Please enter a short reason for this fee adjustment.')
      return
    }

    const numericVal = Number.parseFloat(discountValue)
    if (!Number.isFinite(numericVal) || numericVal < 0) {
      setErrorMsg('Enter a valid discount amount.')
      return
    }

    const convertedVal =
      discountType === 'fixed'
        ? (parseMajorToMinor(discountValue) ?? 0)
        : Math.min(100, Math.round(numericVal))

    const existing = bundle.studentPlans.find(
      (p) => p.studentProfileId === editPlanStudentId,
    )
    const fallbackStruct = bundle.feeStructures[0]
    const basePlan: StudentFeePlan = existing ?? {
      id: `plan-${Date.now()}`,
      studentProfileId: editPlanStudentId,
      structureId: fallbackStruct?.id ?? '',
      structureName: fallbackStruct?.name ?? 'Standard Plan',
      overrideReason: overrideReason.trim(),
      approvedBy: actorName,
      effectiveFrom: new Date().toISOString().slice(0, 10),
      effectiveTo: '2027-06-30',
      installmentsCount: 1,
      lines: (fallbackStruct?.lines ?? []).map((l) => ({
        feeHeadId: l.feeHeadId,
        headName: l.headName,
        baseAmountMinor: l.amountMinor,
        customAmountMinor: l.amountMinor,
        discountType: 'none',
        discountValue: 0,
        discountTag: 'none',
      })),
    }

    const tuitionHeadId = basePlan.lines[0]?.feeHeadId
    const nextPlan: StudentFeePlan = {
      ...basePlan,
      overrideReason: overrideReason.trim(),
      approvedBy: actorName,
      lines: basePlan.lines.map((line) =>
        line.feeHeadId === tuitionHeadId
          ? {
              ...line,
              discountType,
              discountValue: convertedVal,
              discountTag,
            }
          : line,
      ),
    }

    try {
      await onSaveStudentPlan(nextPlan)
      setEditPlanStudentId(null)
      setOverrideReason('')
      setNotice(`Updated fee plan for ${studentName(editPlanStudentId)}.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save fee plan.')
    }
  }

  return (
    <div className="dash-stack">
      <div className="dash-kpi-grid dash-kpi-grid-3">
        <article className="dash-kpi-card">
          <span className="dash-kpi-label">{t.total_billed}</span>
          <strong className="dash-kpi-value">
            {formatMinorMoney(totalInvoicedMinor, bundle.currencyCode)}
          </strong>
        </article>
        <article className="dash-kpi-card">
          <span className="dash-kpi-label">{t.collected}</span>
          <strong className="dash-kpi-value">
            {formatMinorMoney(totalCollectedMinor, bundle.currencyCode)}
          </strong>
        </article>
        <article className="dash-kpi-card">
          <span className="dash-kpi-label">{t.pending_balance}</span>
          <strong className="dash-kpi-value">
            {formatMinorMoney(totalPendingMinor, bundle.currencyCode)}
          </strong>
        </article>
      </div>

      <div className="dash-toolbar">
        <div className="filter-bar dash-filter-bar" role="tablist">
          {(
            [
              ['invoices', t.invoices_payments],
              ['plans', t.student_fee_plans],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? 'active' : ''}
              onClick={() => {
                setErrorMsg(null)
                setNotice(null)
                setTab(id)
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'invoices' && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setGenOpen(true)}
          >
            + {t.generate_invoices}
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="form-error" role="alert">
          {errorMsg}
        </div>
      )}
      {notice && (
        <div className="auth-success" role="status">
          {notice}
        </div>
      )}

      {tab === 'invoices' ? (
        <div className="dash-stack">
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>{t.invoice_no}</th>
                  <th>{t.student}</th>
                  <th>{t.period_due}</th>
                  <th>{t.total_billed}</th>
                  <th>{t.paid}</th>
                  <th>{t.balance}</th>
                  <th>{t.status}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {bundle.invoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="dash-empty-cell">
                      {t.no_invoices_issued}
                    </td>
                  </tr>
                ) : (
                  bundle.invoices.map((inv) => {
                    const balance = Math.max(0, inv.totalMinor - inv.paidMinor)
                    return (
                      <tr key={inv.id}>
                        <td>
                          <code>{inv.invoiceNumber}</code>
                        </td>
                        <td>
                          <strong>{studentName(inv.studentProfileId)}</strong>
                        </td>
                        <td>
                          <span>{inv.periodLabel}</span>
                          <span className="table-sub">{t.due} {inv.dueDate}</span>
                        </td>
                        <td className="mono-num">
                          {formatMinorMoney(inv.totalMinor, bundle.currencyCode)}
                        </td>
                        <td className="mono-num">
                          {formatMinorMoney(inv.paidMinor, bundle.currencyCode)}
                        </td>
                        <td className="mono-num">
                          {formatMinorMoney(balance, bundle.currencyCode)}
                        </td>
                        <td>
                          <span
                            className={`status-pill ${
                              inv.status === 'paid'
                                ? 'status-pill-green'
                                : inv.status === 'overdue'
                                  ? 'status-pill-amber'
                                  : ''
                            }`}
                          >
                            {inv.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td>
                          {balance > 0 && inv.status !== 'cancelled' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => openPaymentModal(inv)}
                            >
                              {t.record_payment}
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          {bundle.payments.length > 0 && (
            <section className="dash-panel">
              <div className="dash-panel-head">
                <h3>{t.recent_payment_receipts}</h3>
              </div>
              <div className="dash-mini-list">
                {bundle.payments.map((pay) => (
                  <div key={pay.id} className="dash-mini-row">
                    <div>
                      <strong>
                        <code>{pay.receiptNumber}</code> ·{' '}
                        {studentName(pay.studentProfileId)}
                      </strong>
                      <span>
                        {pay.method.replace('_', ' ')} · {pay.paymentDate}
                        {pay.referenceNo ? ` · Ref: ${pay.referenceNo}` : ''}
                      </span>
                    </div>
                    <div className="dash-row-end">
                      <strong className="mono-num">
                        {formatMinorMoney(pay.amountMinor, bundle.currencyCode)}
                      </strong>
                      {pay.isReversed ? (
                        <span className="tier-badge">{t.reversed}</span>
                      ) : (
                        <button
                          type="button"
                          className="btn-link-danger"
                          disabled={busy}
                          onClick={() =>
                            void onReversePayment(pay.id).then((m) => {
                              if (m) setNotice(m)
                            })
                          }
                        >
                          {t.reverse}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>{t.student}</th>
                <th>{t.fee_template}</th>
                <th>{t.monthly_fee}</th>
                <th>{t.discount_waiver}</th>
                <th>{t.reason_approver}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {students.map((sp) => {
                const plan = bundle.studentPlans.find(
                  (p) => p.studentProfileId === sp.id,
                )
                const summary = plan ? calculatePlanLineSummary(plan) : null
                return (
                  <tr key={sp.id}>
                    <td>
                      <strong>{studentName(sp.id)}</strong>
                      <span className="table-sub">
                        {sp.className}-{sp.sectionName}
                      </span>
                    </td>
                    <td>{plan?.structureName ?? t.standard}</td>
                    <td className="mono-num">
                      {summary
                        ? formatMinorMoney(
                            summary.totalMinor,
                            bundle.currencyCode,
                          )
                        : t.standard}
                    </td>
                    <td className="mono-num">
                      {summary && summary.discountMinor > 0
                        ? formatMinorMoney(
                            summary.discountMinor,
                            bundle.currencyCode,
                          )
                        : t.none}
                    </td>
                    <td>
                      <span>{plan?.overrideReason ?? t.no_override}</span>
                      {plan && (
                        <span className="table-sub">{t.by_approver.replace('{0}', plan.approvedBy)}</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setEditPlanStudentId(sp.id)
                          setOverrideReason(plan?.overrideReason ?? '')
                        }}
                      >
                        {t.edit_discount}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <DashModal
        open={genOpen}
        title={t.generate_monthly_invoices}
        subtitle={t.generate_invoices_sub}
        onClose={() => setGenOpen(false)}
      >
        <form
          className="dash-modal-form"
          onSubmit={(e) => void handleIssueSubmit(e)}
        >
          <div className="dash-form-grid">
            <label>
              <span>{t.billing_month_period}</span>
              <input
                type="text"
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
              />
            </label>
            <label>
              <span>{t.due_date}</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </label>
          </div>
          <label>
            <span>{t.students_to_bill}</span>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            >
              <option value="all">{t.all_active_students.replace('{0}', students.length.toString())}</option>
              <option value="Grade 9">Grade 9</option>
              <option value="Grade 10">Grade 10</option>
              <option value="Grade 11">Grade 11</option>
              <option value="Grade 12">Grade 12</option>
            </select>
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setGenOpen(false)}
            >
              {t.cancel}
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? t.issuing : t.generate_invoices}
            </button>
          </div>
        </form>
      </DashModal>

      <DashModal
        open={Boolean(payInvoice)}
        title={
          payInvoice
            ? `${t.record_payment} · ${payInvoice.invoiceNumber}`
            : t.record_payment
        }
        subtitle={
          payInvoice
            ? `${t.student}: ${studentName(payInvoice.studentProfileId)}`
            : undefined
        }
        onClose={() => setPayInvoice(null)}
      >
        <form
          className="dash-modal-form"
          onSubmit={(e) => void handlePaymentSubmit(e)}
        >
          <div className="dash-form-grid">
            <label>
              <span>{t.amount_currency.replace('{0}', bundle.currencyCode)}</span>
              <input
                type="text"
                value={payAmountMajor}
                onChange={(e) => setPayAmountMajor(e.target.value)}
              />
            </label>
            <label>
              <span>{t.payment_method}</span>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              >
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank transfer</option>
                <option value="card">Card</option>
                <option value="cheque">Cheque</option>
                <option value="online">Online</option>
              </select>
            </label>
          </div>
          <label>
            <span>{t.ref_receipt_optional}</span>
            <input
              type="text"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="e.g. HBL-442109"
            />
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setPayInvoice(null)}
            >
              {t.cancel}
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? t.saving : t.save_payment}
            </button>
          </div>
        </form>
      </DashModal>

      <DashModal
        open={Boolean(editPlanStudentId)}
        title={t.edit_student_fee_discount}
        subtitle={
          editPlanStudentId ? studentName(editPlanStudentId) : undefined
        }
        onClose={() => setEditPlanStudentId(null)}
      >
        <form
          className="dash-modal-form"
          onSubmit={(e) => void handleSavePlanSubmit(e)}
        >
          <div className="dash-form-grid">
            <label>
              <span>{t.discount_type}</span>
              <select
                value={discountType}
                onChange={(e) =>
                  setDiscountType(
                    e.target.value as 'none' | 'percent' | 'fixed',
                  )
                }
              >
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed ({bundle.currencyCode})</option>
                <option value="none">No discount</option>
              </select>
            </label>
            <label>
              <span>{t.discount_value}</span>
              <input
                type="text"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
              />
            </label>
          </div>
          <label>
            <span>{t.discount_category}</span>
            <select
              value={discountTag}
              onChange={(e) =>
                setDiscountTag(
                  e.target.value as
                    | 'sibling'
                    | 'scholarship'
                    | 'waiver'
                    | 'none',
                )
              }
            >
              <option value="sibling">Sibling discount</option>
              <option value="scholarship">Scholarship</option>
              <option value="waiver">Fee waiver</option>
              <option value="none">Other</option>
            </select>
          </label>
          <label>
            <span>{t.reason_required}</span>
            <input
              type="text"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="e.g. Two siblings enrolled"
            />
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setEditPlanStudentId(null)}
            >
              {t.cancel}
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {t.save_discount}
            </button>
          </div>
        </form>
      </DashModal>
    </div>
  )
}
