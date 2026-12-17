import type { TenantCurrencyConfig } from '../utils/money.ts'

export type FeeFrequency = 'one_time' | 'monthly' | 'per_term'
export type InvoiceStatus =
  | 'draft'
  | 'issued'
  | 'partially_paid'
  | 'paid'
  | 'overdue'
  | 'cancelled'

export type PaymentMethod =
  | 'cash'
  | 'bank_transfer'
  | 'cheque'
  | 'card'
  | 'online'

export type LedgerEntryType = 'debit' | 'credit'

export type LedgerReferenceType =
  | 'invoice'
  | 'payment'
  | 'discount'
  | 'late_fine'
  | 'refund'
  | 'adjustment'
  | 'reversal'

export interface FeeHead {
  id: string
  code: string
  name: string
  description: string
  defaultAmountMinor: number
  isActive: boolean
}

export interface FeeStructureLine {
  feeHeadId: string
  headName: string
  amountMinor: number
}

export interface FeeStructure {
  id: string
  name: string
  className: string
  term: string
  frequency: FeeFrequency
  lines: FeeStructureLine[]
  isActive: boolean
}

export interface StudentFeePlanLine {
  feeHeadId: string
  headName: string
  baseAmountMinor: number
  customAmountMinor: number
  discountType: 'none' | 'percent' | 'fixed'
  discountValue: number
  discountTag: 'none' | 'scholarship' | 'sibling' | 'waiver'
}

export interface StudentFeePlan {
  id: string
  studentProfileId: string
  structureId: string
  structureName: string
  lines: StudentFeePlanLine[]
  overrideReason: string
  approvedBy: string
  effectiveFrom: string
  effectiveTo: string
  installmentsCount: number
}

export interface InvoiceLineItem {
  feeHeadId: string
  headName: string
  grossMinor: number
  discountMinor: number
  netMinor: number
}

export interface FeeInvoice {
  id: string
  studentProfileId: string
  invoiceNumber: string
  periodLabel: string
  lineItems: InvoiceLineItem[]
  subtotalMinor: number
  discountMinor: number
  lateFeeMinor: number
  totalMinor: number
  paidMinor: number
  dueDate: string
  issuedDate: string
  status: InvoiceStatus
  issuedBy: string
}

export interface PaymentAllocation {
  invoiceId: string
  invoiceNumber: string
  amountMinor: number
}

export interface FeePayment {
  id: string
  studentProfileId: string
  receiptNumber: string
  idempotencyKey: string
  amountMinor: number
  method: PaymentMethod
  referenceNo: string
  receivedBy: string
  paymentDate: string
  allocations: PaymentAllocation[]
  isReversed: boolean
}

export interface LedgerEntry {
  id: string
  studentProfileId: string
  account: string
  type: LedgerEntryType
  amountMinor: number
  date: string
  referenceType: LedgerReferenceType
  referenceId: string
  referenceCode: string
  description: string
  approvalStatus: 'approved' | 'pending_second_approval'
  approvedBy: string
  createdBy: string
  createdAt: string
}

export interface FeePeriod {
  id: string
  label: string
  startDate: string
  endDate: string
  isLocked: boolean
  lockedBy?: string
}

export interface FeeModuleBundle {
  currencyCode: TenantCurrencyConfig['code']
  secondApprovalThresholdMinor: number
  feeHeads: FeeHead[]
  feeStructures: FeeStructure[]
  studentPlans: StudentFeePlan[]
  periods: FeePeriod[]
  invoices: FeeInvoice[]
  payments: FeePayment[]
  ledgerEntries: LedgerEntry[]
}
