import type {
  FeeInvoice,
  FeeModuleBundle,
  FeePayment,
  InvoiceLineItem,
  LedgerEntry,
  LedgerReferenceType,
  PaymentAllocation,
  PaymentMethod,
  StudentFeePlan,
} from '../types/fees.ts'

export interface LedgerRowWithBalance extends LedgerEntry {
  runningBalanceMinor: number
}

export function computeStudentBalanceMinor(
  entries: LedgerEntry[],
  studentProfileId: string,
): number {
  return entries
    .filter((entry) => entry.studentProfileId === studentProfileId)
    .reduce(
      (sum, entry) =>
        entry.type === 'debit'
          ? sum + entry.amountMinor
          : sum - entry.amountMinor,
      0,
    )
}

export function getStudentLedgerWithRunningBalance(
  entries: LedgerEntry[],
  studentProfileId: string,
): LedgerRowWithBalance[] {
  const sorted = [...entries]
    .filter((entry) => entry.studentProfileId === studentProfileId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  let running = 0
  return sorted.map((entry) => {
    running =
      entry.type === 'debit'
        ? running + entry.amountMinor
        : running - entry.amountMinor
    return {
      ...entry,
      runningBalanceMinor: running,
    }
  })
}

export function calculatePlanLineSummary(plan: StudentFeePlan): {
  lineItems: InvoiceLineItem[]
  subtotalMinor: number
  discountMinor: number
  totalMinor: number
} {
  const lineItems: InvoiceLineItem[] = plan.lines.map((line) => {
    const grossMinor = line.customAmountMinor
    let discountMinor = 0
    if (line.discountType === 'percent') {
      discountMinor = Math.round((grossMinor * line.discountValue) / 100)
    } else if (line.discountType === 'fixed') {
      discountMinor = Math.min(grossMinor, line.discountValue)
    }
    return {
      feeHeadId: line.feeHeadId,
      headName: line.headName,
      grossMinor,
      discountMinor,
      netMinor: Math.max(0, grossMinor - discountMinor),
    }
  })

  const subtotalMinor = lineItems.reduce((s, item) => s + item.grossMinor, 0)
  const discountMinor = lineItems.reduce((s, item) => s + item.discountMinor, 0)
  const totalMinor = Math.max(0, subtotalMinor - discountMinor)

  return { lineItems, subtotalMinor, discountMinor, totalMinor }
}

export function isPeriodLocked(
  bundle: FeeModuleBundle,
  periodLabel: string,
): boolean {
  return bundle.periods.some(
    (period) => period.label === periodLabel && period.isLocked,
  )
}

export function nextSequentialNumber(
  prefix: string,
  existingCodes: string[],
): string {
  const year = new Date().getFullYear()
  const maxSeq = existingCodes.reduce((max, code) => {
    const parts = code.split('-')
    const num = Number.parseInt(parts[parts.length - 1] ?? '0', 10)
    return Number.isFinite(num) ? Math.max(max, num) : max
  }, 0)
  return `${prefix}-${year}-${String(maxSeq + 1).padStart(4, '0')}`
}

export function issueInvoicesInBundle(
  bundle: FeeModuleBundle,
  targets: { studentProfileId: string; plan: StudentFeePlan }[],
  periodLabel: string,
  dueDate: string,
  issuedBy: string,
): { nextBundle: FeeModuleBundle; issuedCount: number; error?: string } {
  if (isPeriodLocked(bundle, periodLabel)) {
    return {
      nextBundle: bundle,
      issuedCount: 0,
      error: `Billing period "${periodLabel}" is locked. Open a new period or post adjustments in the open period.`,
    }
  }

  let invoices = [...bundle.invoices]
  let ledgerEntries = [...bundle.ledgerEntries]
  const today = new Date().toISOString().slice(0, 10)
  let issuedCount = 0

  for (const target of targets) {
    const summary = calculatePlanLineSummary(target.plan)
    if (summary.totalMinor <= 0) continue

    const invoiceNumber = nextSequentialNumber(
      'INV',
      invoices.map((i) => i.invoiceNumber),
    )
    const invoiceId = `inv-${Date.now()}-${issuedCount + 1}`

    const newInvoice: FeeInvoice = {
      id: invoiceId,
      studentProfileId: target.studentProfileId,
      invoiceNumber,
      periodLabel,
      lineItems: summary.lineItems,
      subtotalMinor: summary.subtotalMinor,
      discountMinor: summary.discountMinor,
      lateFeeMinor: 0,
      totalMinor: summary.totalMinor,
      paidMinor: 0,
      dueDate,
      issuedDate: today,
      status: 'issued',
      issuedBy,
    }

    const debitEntry: LedgerEntry = {
      id: `led-${Date.now()}-${issuedCount + 1}`,
      studentProfileId: target.studentProfileId,
      account: 'Student Receivable',
      type: 'debit',
      amountMinor: summary.totalMinor,
      date: today,
      referenceType: 'invoice',
      referenceId: invoiceId,
      referenceCode: invoiceNumber,
      description: `Fee voucher ${invoiceNumber} for ${periodLabel}`,
      approvalStatus: 'approved',
      approvedBy: issuedBy,
      createdBy: issuedBy,
      createdAt: new Date().toISOString(),
    }

    invoices = [newInvoice, ...invoices]
    ledgerEntries = [...ledgerEntries, debitEntry]
    issuedCount += 1
  }

  return {
    nextBundle: { ...bundle, invoices, ledgerEntries },
    issuedCount,
  }
}

export function postPaymentInBundle(
  bundle: FeeModuleBundle,
  params: {
    studentProfileId: string
    amountMinor: number
    method: PaymentMethod
    referenceNo: string
    receivedBy: string
    idempotencyKey: string
    selectedInvoiceIds: string[]
  },
): {
  nextBundle: FeeModuleBundle
  payment?: FeePayment
  deduplicated?: boolean
  error?: string
} {
  const existing = bundle.payments.find(
    (p) => p.idempotencyKey === params.idempotencyKey,
  )
  if (existing) {
    return { nextBundle: bundle, payment: existing, deduplicated: true }
  }

  if (params.amountMinor <= 0) {
    return { nextBundle: bundle, error: 'Payment amount must be greater than zero.' }
  }

  const receiptNumber = nextSequentialNumber(
    'RCP',
    bundle.payments.map((p) => p.receiptNumber),
  )
  const paymentId = `pay-${Date.now()}`
  const today = new Date().toISOString().slice(0, 10)

  let remainingMinor = params.amountMinor
  const allocations: PaymentAllocation[] = []

  const updatedInvoices = bundle.invoices.map((invoice) => {
    if (
      invoice.studentProfileId !== params.studentProfileId ||
      invoice.status === 'paid' ||
      invoice.status === 'cancelled' ||
      remainingMinor <= 0
    ) {
      return invoice
    }

    const shouldAllocate =
      params.selectedInvoiceIds.length === 0 ||
      params.selectedInvoiceIds.includes(invoice.id)

    if (!shouldAllocate) return invoice

    const outstanding = Math.max(0, invoice.totalMinor - invoice.paidMinor)
    if (outstanding <= 0) return invoice

    const applied = Math.min(outstanding, remainingMinor)
    remainingMinor -= applied
    allocations.push({
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      amountMinor: applied,
    })

    const nextPaid = invoice.paidMinor + applied
    return {
      ...invoice,
      paidMinor: nextPaid,
      status:
        nextPaid >= invoice.totalMinor
          ? ('paid' as const)
          : ('partially_paid' as const),
    }
  })

  const newPayment: FeePayment = {
    id: paymentId,
    studentProfileId: params.studentProfileId,
    receiptNumber,
    idempotencyKey: params.idempotencyKey,
    amountMinor: params.amountMinor,
    method: params.method,
    referenceNo: params.referenceNo.trim() || receiptNumber,
    receivedBy: params.receivedBy,
    paymentDate: today,
    allocations,
    isReversed: false,
  }

  const allocText =
    allocations.length > 0
      ? allocations.map((a) => a.invoiceNumber).join(', ')
      : 'advance credit'

  const creditEntry: LedgerEntry = {
    id: `led-${Date.now()}`,
    studentProfileId: params.studentProfileId,
    account: 'Student Receivable',
    type: 'credit',
    amountMinor: params.amountMinor,
    date: today,
    referenceType: 'payment',
    referenceId: paymentId,
    referenceCode: receiptNumber,
    description: `${params.method.replace('_', ' ')} (${newPayment.referenceNo}) applied to ${allocText}`,
    approvalStatus: 'approved',
    approvedBy: params.receivedBy,
    createdBy: params.receivedBy,
    createdAt: new Date().toISOString(),
  }

  return {
    nextBundle: {
      ...bundle,
      invoices: updatedInvoices,
      payments: [newPayment, ...bundle.payments],
      ledgerEntries: [...bundle.ledgerEntries, creditEntry],
    },
    payment: newPayment,
  }
}

export function reversePaymentInBundle(
  bundle: FeeModuleBundle,
  paymentId: string,
  actor: string,
  reason: string,
): { nextBundle: FeeModuleBundle; error?: string } {
  const target = bundle.payments.find((p) => p.id === paymentId)
  if (!target) {
    return { nextBundle: bundle, error: 'Payment record not found.' }
  }
  if (target.isReversed) {
    return { nextBundle: bundle, error: 'This payment was already reversed.' }
  }

  const allocationByInvoice = new Map(
    target.allocations.map((a) => [a.invoiceId, a.amountMinor]),
  )

  const updatedInvoices = bundle.invoices.map((invoice) => {
    const allocated = allocationByInvoice.get(invoice.id)
    if (!allocated) return invoice
    const nextPaid = Math.max(0, invoice.paidMinor - allocated)
    return {
      ...invoice,
      paidMinor: nextPaid,
      status: nextPaid === 0 ? ('issued' as const) : ('partially_paid' as const),
    }
  })

  const reversalEntry: LedgerEntry = {
    id: `led-rev-${Date.now()}`,
    studentProfileId: target.studentProfileId,
    account: 'Student Receivable',
    type: 'debit',
    amountMinor: target.amountMinor,
    date: new Date().toISOString().slice(0, 10),
    referenceType: 'reversal',
    referenceId: target.id,
    referenceCode: `REV-${target.receiptNumber}`,
    description: `Reversal of ${target.receiptNumber}: ${reason || 'Voided receipt'}`,
    approvalStatus: 'approved',
    approvedBy: actor,
    createdBy: actor,
    createdAt: new Date().toISOString(),
  }

  return {
    nextBundle: {
      ...bundle,
      invoices: updatedInvoices,
      payments: bundle.payments.map((p) =>
        p.id === paymentId ? { ...p, isReversed: true } : p,
      ),
      ledgerEntries: [...bundle.ledgerEntries, reversalEntry],
    },
  }
}

export function postAdjustmentEntryInBundle(
  bundle: FeeModuleBundle,
  params: {
    studentProfileId: string
    referenceType: Extract<
      LedgerReferenceType,
      'discount' | 'late_fine' | 'refund' | 'adjustment'
    >
    amountMinor: number
    description: string
    createdBy: string
  },
): FeeModuleBundle {
  const isCredit =
    params.referenceType === 'discount' || params.referenceType === 'adjustment'
  const needsSecondApproval =
    isCredit && params.amountMinor > bundle.secondApprovalThresholdMinor

  const entry: LedgerEntry = {
    id: `led-adj-${Date.now()}`,
    studentProfileId: params.studentProfileId,
    account: 'Student Receivable',
    type: isCredit ? 'credit' : 'debit',
    amountMinor: params.amountMinor,
    date: new Date().toISOString().slice(0, 10),
    referenceType: params.referenceType,
    referenceId: `adj-${Date.now()}`,
    referenceCode: `ADJ-${String(bundle.ledgerEntries.length + 1).padStart(4, '0')}`,
    description: params.description,
    approvalStatus: needsSecondApproval
      ? 'pending_second_approval'
      : 'approved',
    approvedBy: needsSecondApproval
      ? 'Pending Principal Approval'
      : params.createdBy,
    createdBy: params.createdBy,
    createdAt: new Date().toISOString(),
  }

  return {
    ...bundle,
    ledgerEntries: [...bundle.ledgerEntries, entry],
  }
}

export function computeAgingBuckets(
  invoices: FeeInvoice[],
  referenceDateIso = '2026-12-11',
): {
  currentMinor: number
  days30Minor: number
  days60Minor: number
  days90PlusMinor: number
} {
  const refMs = new Date(referenceDateIso).getTime()
  let currentMinor = 0
  let days30Minor = 0
  let days60Minor = 0
  let days90PlusMinor = 0

  for (const inv of invoices) {
    if (inv.status === 'paid' || inv.status === 'cancelled') continue
    const outstanding = Math.max(0, inv.totalMinor - inv.paidMinor)
    if (outstanding === 0) continue

    const dueMs = new Date(inv.dueDate).getTime()
    const daysOverdue = Math.floor((refMs - dueMs) / (1000 * 60 * 60 * 24))

    if (daysOverdue <= 0) {
      currentMinor += outstanding
    } else if (daysOverdue <= 30) {
      days30Minor += outstanding
    } else if (daysOverdue <= 60) {
      days60Minor += outstanding
    } else {
      days90PlusMinor += outstanding
    }
  }

  return { currentMinor, days30Minor, days60Minor, days90PlusMinor }
}
