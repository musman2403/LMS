import { supabase } from '../lib/supabase.ts'
import type {
  FeeHead,
  FeeInvoice,
  FeeModuleBundle,
  FeePayment,
  FeePeriod,
  FeeStructure,
  InvoiceLineItem,
  LedgerEntry,
  PaymentAllocation,
  PaymentMethod,
  StudentFeePlan,
} from '../types/fees.ts'
import type {
  AppUserRecord,
  RolePermissionEntry,
  StudentProfileRecord,
  TeacherProfileRecord,
  UserAuditEntry,
} from '../types/users.ts'
import type { TenantCurrencyConfig } from '../utils/money.ts'

export interface LivePhase2Payload {
  users: AppUserRecord[]
  studentProfiles: StudentProfileRecord[]
  teacherProfiles: TeacherProfileRecord[]
  permissions: RolePermissionEntry[]
  auditLogs: UserAuditEntry[]
  feeBundle: FeeModuleBundle
}

function client() {
  if (!supabase) {
    throw new Error('Supabase client is not configured.')
  }
  return supabase
}

const ROLE_LABELS: Record<string, string> = {
  Principal: 'Staff · Principal',
  Accountant: 'Staff · Accountant',
  Registrar: 'Staff · Registrar',
  'Front Desk': 'Staff · Front Desk',
  teacher: 'Teacher',
  guardian: 'Guardian / Parent',
}

export async function fetchLivePhase2Data(
  tenantId: string,
  currencyCode: TenantCurrencyConfig['code'] = 'PKR',
): Promise<LivePhase2Payload> {
  const db = client()

  const [
    usersRes,
    studentsRes,
    teachersRes,
    permsRes,
    auditRes,
    headsRes,
    structsRes,
    plansRes,
    periodsRes,
    invoicesRes,
    paymentsRes,
    allocsRes,
    ledgerRes,
  ] = await Promise.all([
    db
      .from('app_users')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    db
      .from('student_profiles')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    db
      .from('teacher_profiles')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    db.from('role_permissions').select('*').eq('tenant_id', tenantId),
    db
      .from('user_audit_logs')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(50),
    db
      .from('fee_heads')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('code', { ascending: true }),
    db
      .from('fee_structures')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    db
      .from('student_fee_plans')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    db
      .from('fee_periods')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('start_date', { ascending: false }),
    db
      .from('fee_invoices')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    db
      .from('payments')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    db.from('payment_allocations').select('*').eq('tenant_id', tenantId),
    db
      .from('ledger_entries')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: true }),
  ])

  const firstError =
    usersRes.error ??
    studentsRes.error ??
    teachersRes.error ??
    permsRes.error ??
    auditRes.error ??
    headsRes.error ??
    structsRes.error ??
    plansRes.error ??
    periodsRes.error ??
    invoicesRes.error ??
    paymentsRes.error ??
    allocsRes.error ??
    ledgerRes.error

  if (firstError) {
    throw new Error(firstError.message)
  }

  const invoiceCodeById = new Map(
    (invoicesRes.data ?? []).map((inv) => [inv.id as string, inv.invoice_number as string]),
  )

  const allocsByPaymentId = new Map<string, PaymentAllocation[]>()
  for (const row of allocsRes.data ?? []) {
    const payId = row.payment_id as string
    const list = allocsByPaymentId.get(payId) ?? []
    list.push({
      invoiceId: row.invoice_id as string,
      invoiceNumber: invoiceCodeById.get(row.invoice_id as string) ?? 'INV',
      amountMinor: Number(row.amount_minor),
    })
    allocsByPaymentId.set(payId, list)
  }

  const structuresById = new Map(
    (structsRes.data ?? []).map((s) => [s.id as string, s.name as string]),
  )

  const users: AppUserRecord[] = (usersRes.data ?? []).map((row) => ({
    id: row.id as string,
    fullName: row.full_name as string,
    email: row.email as string,
    phone: (row.phone as string | null) ?? '',
    role: row.role as AppUserRecord['role'],
    staffSubRole: (row.staff_sub_role as AppUserRecord['staffSubRole']) ?? undefined,
    status: row.status as AppUserRecord['status'],
    forcePasswordReset: Boolean(row.force_password_reset),
    twoFactorEnabled: Boolean(row.two_factor_enabled),
    lastLoginAt: (row.last_login_at as string | null) ?? null,
    activeSessions: 1,
    notificationPrefs: (row.notification_prefs as AppUserRecord['notificationPrefs']) ?? {
      email: true,
      sms: false,
      whatsapp: true,
    },
  }))

  const studentProfiles: StudentProfileRecord[] = (studentsRes.data ?? []).map(
    (row) => ({
      id: row.id as string,
      userId: row.user_id as string,
      admissionNo: row.admission_no as string,
      className: row.class_name as string,
      sectionName: row.section_name as string,
      admissionDate: row.admission_date as string,
      dateOfBirth: (row.date_of_birth as string | null) ?? '2010-01-01',
      gender: ((row.gender as string | null) ?? 'Other') as StudentProfileRecord['gender'],
      address: (row.address as string | null) ?? '',
      guardianUserId: (row.guardian_user_id as string | null) ?? undefined,
      guardianName: row.guardian_name as string,
      guardianRelation: (row.guardian_relation as string) ?? 'Parent',
      guardianPhone: row.guardian_phone as string,
      guardianEmail: (row.guardian_email as string | null) ?? '',
      guardianCnic: (row.guardian_cnic as string | null) ?? '',
      emergencyContact: (row.emergency_contact as string | null) ?? '',
      previousSchool: (row.previous_school as string | null) ?? '',
      documents: (row.documents as string[]) ?? [],
      enrollmentHistory: (row.enrollment_history as string[]) ?? [],
      statusFlag: row.status_flag as StudentProfileRecord['statusFlag'],
      attendancePct: 100,
      averageGrade: 'A',
    }),
  )

  const teacherProfiles: TeacherProfileRecord[] = (teachersRes.data ?? []).map(
    (row) => ({
      id: row.id as string,
      userId: row.user_id as string,
      employeeId: row.employee_id as string,
      department: row.department as string,
      qualifications: (row.qualifications as string | null) ?? '',
      joiningDate: row.joining_date as string,
      subjects: (row.subjects as string[]) ?? [],
      assignedSections: (row.assigned_sections as string[]) ?? [],
      documents: (row.documents as string[]) ?? [],
      dutyStatus: row.duty_status as TeacherProfileRecord['dutyStatus'],
    }),
  )

  const permissions: RolePermissionEntry[] = (permsRes.data ?? []).map((row) => ({
    roleKey: row.role_key as string,
    roleLabel: ROLE_LABELS[row.role_key as string] ?? (row.role_key as string),
    usersView: Boolean(row.can_view),
    usersEdit: Boolean(row.can_create || row.can_edit),
    feesIssue: Boolean(
      (row.role_key === 'Principal' || row.role_key === 'Accountant') &&
        row.can_create,
    ),
    feesApproveWaiver: Boolean(row.can_approve),
    academicsEdit: Boolean(row.can_edit),
  }))

  const auditLogs: UserAuditEntry[] = (auditRes.data ?? []).map((row) => ({
    id: row.id as string,
    actor: row.actor_name as string,
    targetName: (row.note as string | null) ?? 'Workspace',
    action: row.action as string,
    detail: (row.note as string | null) ?? '',
    createdAt: row.created_at as string,
  }))

  const feeHeads: FeeHead[] = (headsRes.data ?? []).map((row) => ({
    id: row.id as string,
    code: row.code as string,
    name: row.name as string,
    description: (row.description as string | null) ?? '',
    defaultAmountMinor: Number(row.default_amount_minor),
    isActive: Boolean(row.is_active),
  }))

  const feeStructures: FeeStructure[] = (structsRes.data ?? []).map((row) => ({
    id: row.id as string,
    name: row.name as string,
    className: row.class_name as string,
    term: row.term as string,
    frequency: row.frequency as FeeStructure['frequency'],
    lines: (row.lines as FeeStructure['lines']) ?? [],
    isActive: Boolean(row.is_active),
  }))

  const studentPlans: StudentFeePlan[] = (plansRes.data ?? []).map((row) => ({
    id: row.id as string,
    studentProfileId: row.student_profile_id as string,
    structureId: (row.fee_structure_id as string | null) ?? '',
    structureName:
      structuresById.get((row.fee_structure_id as string | null) ?? '') ??
      'Custom Plan',
    lines: (row.lines as StudentFeePlan['lines']) ?? [],
    overrideReason: (row.override_reason as string | null) ?? 'Standard plan',
    approvedBy: (row.approved_by as string | null) ?? 'Administrator',
    effectiveFrom: row.effective_from as string,
    effectiveTo: (row.effective_to as string | null) ?? '2027-06-30',
    installmentsCount: 1,
  }))

  const periods: FeePeriod[] = (periodsRes.data ?? []).map((row) => ({
    id: row.id as string,
    label: row.label as string,
    startDate: row.start_date as string,
    endDate: row.end_date as string,
    isLocked: Boolean(row.is_locked),
    lockedBy: (row.locked_by as string | null) ?? undefined,
  }))

  const invoices: FeeInvoice[] = (invoicesRes.data ?? []).map((row) => ({
    id: row.id as string,
    studentProfileId: row.student_profile_id as string,
    invoiceNumber: row.invoice_number as string,
    periodLabel: row.period_label as string,
    lineItems: (row.line_items as InvoiceLineItem[]) ?? [],
    subtotalMinor: Number(row.subtotal_minor),
    discountMinor: Number(row.discount_minor),
    lateFeeMinor: Number(row.late_fee_minor),
    totalMinor: Number(row.total_minor),
    paidMinor: Number(row.paid_minor),
    dueDate: row.due_date as string,
    issuedDate: (row.created_at as string).slice(0, 10),
    status: row.status as FeeInvoice['status'],
    issuedBy: row.issued_by as string,
  }))

  const payments: FeePayment[] = (paymentsRes.data ?? []).map((row) => ({
    id: row.id as string,
    studentProfileId: row.student_profile_id as string,
    receiptNumber: row.receipt_number as string,
    idempotencyKey: row.idempotency_key as string,
    amountMinor: Number(row.amount_minor),
    method: row.method as PaymentMethod,
    referenceNo: (row.reference_no as string | null) ?? '',
    receivedBy: row.received_by as string,
    paymentDate: row.payment_date as string,
    allocations: allocsByPaymentId.get(row.id as string) ?? [],
    isReversed: Boolean(row.is_reversed),
  }))

  const ledgerEntries: LedgerEntry[] = (ledgerRes.data ?? []).map((row) => ({
    id: row.id as string,
    studentProfileId: row.student_profile_id as string,
    account: row.account as string,
    type: row.entry_type as LedgerEntry['type'],
    amountMinor: Number(row.amount_minor),
    date: row.entry_date as string,
    referenceType: row.reference_type as LedgerEntry['referenceType'],
    referenceId: (row.reference_id as string | null) ?? (row.id as string),
    referenceCode: row.reference_code as string,
    description: row.description as string,
    approvalStatus: row.approval_status as LedgerEntry['approvalStatus'],
    approvedBy: (row.approved_by as string | null) ?? 'Approved',
    createdBy: row.created_by as string,
    createdAt: row.created_at as string,
  }))

  return {
    users,
    studentProfiles,
    teacherProfiles,
    permissions,
    auditLogs,
    feeBundle: {
      currencyCode,
      secondApprovalThresholdMinor: 500000,
      feeHeads,
      feeStructures,
      studentPlans,
      periods,
      invoices,
      payments,
      ledgerEntries,
    },
  }
}

export async function updateAppUserInDb(
  id: string,
  patch: Partial<AppUserRecord>,
): Promise<void> {
  const db = client()
  const payload: Record<string, unknown> = {}
  if (patch.status !== undefined) payload.status = patch.status
  if (patch.twoFactorEnabled !== undefined)
    payload.two_factor_enabled = patch.twoFactorEnabled
  if (patch.forcePasswordReset !== undefined)
    payload.force_password_reset = patch.forcePasswordReset

  const { error } = await db.from('app_users').update(payload).eq('id', id)
  if (error) throw new Error(error.message)
}

export async function createStudentWithProfileInDb(
  tenantId: string,
  user: AppUserRecord,
  profile: StudentProfileRecord,
  actorName: string,
): Promise<{ userId: string; profileId: string }> {
  const db = client()

  const { data: userRow, error: userErr } = await db
    .from('app_users')
    .insert({
      tenant_id: tenantId,
      full_name: user.fullName,
      email: user.email,
      phone: user.phone,
      role: 'student',
      status: user.status,
      force_password_reset: user.forcePasswordReset,
      two_factor_enabled: user.twoFactorEnabled,
    })
    .select('id')
    .single()

  if (userErr) throw new Error(userErr.message)

  const { data: spRow, error: spErr } = await db
    .from('student_profiles')
    .insert({
      tenant_id: tenantId,
      user_id: userRow.id,
      admission_no: profile.admissionNo,
      class_name: profile.className,
      section_name: profile.sectionName,
      admission_date: profile.admissionDate,
      date_of_birth: profile.dateOfBirth,
      gender: profile.gender,
      address: profile.address,
      guardian_name: profile.guardianName,
      guardian_relation: profile.guardianRelation,
      guardian_phone: profile.guardianPhone,
      guardian_email: profile.guardianEmail || null,
      guardian_cnic: profile.guardianCnic || null,
      emergency_contact: profile.emergencyContact || null,
      previous_school: profile.previousSchool || null,
      documents: profile.documents,
      enrollment_history: profile.enrollmentHistory,
      status_flag: profile.statusFlag,
    })
    .select('id')
    .single()

  if (spErr) throw new Error(spErr.message)

  await db.from('user_audit_logs').insert({
    tenant_id: tenantId,
    actor_name: actorName,
    target_user_id: userRow.id,
    action: 'CREATED_STUDENT_PROFILE',
    note: `${user.fullName} (${profile.admissionNo})`,
  })

  return { userId: userRow.id as string, profileId: spRow.id as string }
}

export async function updateStudentProfileInDb(
  id: string,
  patch: Partial<StudentProfileRecord>,
): Promise<void> {
  const db = client()
  const payload: Record<string, unknown> = {}
  if (patch.statusFlag !== undefined) payload.status_flag = patch.statusFlag
  const { error } = await db
    .from('student_profiles')
    .update(payload)
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function updateTeacherProfileInDb(
  id: string,
  patch: Partial<TeacherProfileRecord>,
): Promise<void> {
  const db = client()
  const payload: Record<string, unknown> = {}
  if (patch.dutyStatus !== undefined) payload.duty_status = patch.dutyStatus
  const { error } = await db
    .from('teacher_profiles')
    .update(payload)
    .eq('id', id)
  if (error) throw new Error(error.message)
}

export async function togglePermissionInDb(
  tenantId: string,
  row: RolePermissionEntry,
): Promise<void> {
  const db = client()
  const { error } = await db
    .from('role_permissions')
    .update({
      can_view: row.usersView,
      can_create: row.usersEdit || row.feesIssue,
      can_edit: row.academicsEdit || row.usersEdit,
      can_approve: row.feesApproveWaiver,
    })
    .eq('tenant_id', tenantId)
    .eq('role_key', row.roleKey)
  if (error) throw new Error(error.message)
}

export async function insertAuditLogInDb(
  tenantId: string,
  actorName: string,
  action: string,
  note: string,
): Promise<void> {
  const db = client()
  await db.from('user_audit_logs').insert({
    tenant_id: tenantId,
    actor_name: actorName,
    action,
    note,
  })
}

export async function createFeeHeadInDb(
  tenantId: string,
  head: Omit<FeeHead, 'id'>,
): Promise<void> {
  const db = client()
  const { error } = await db.from('fee_heads').insert({
    tenant_id: tenantId,
    code: head.code,
    name: head.name,
    description: head.description,
    default_amount_minor: head.defaultAmountMinor,
    is_active: head.isActive,
  })
  if (error) throw new Error(error.message)
}

export async function createFeeStructureInDb(
  tenantId: string,
  structure: Omit<FeeStructure, 'id'>,
): Promise<void> {
  const db = client()
  const { error } = await db.from('fee_structures').insert({
    tenant_id: tenantId,
    name: structure.name,
    class_name: structure.className,
    term: structure.term,
    frequency: structure.frequency,
    lines: structure.lines,
    is_active: structure.isActive,
  })
  if (error) throw new Error(error.message)
}

export async function upsertStudentFeePlanInDb(
  tenantId: string,
  plan: StudentFeePlan,
): Promise<void> {
  const db = client()
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      plan.id,
    )

  if (isUuid) {
    const { error } = await db
      .from('student_fee_plans')
      .update({
        lines: plan.lines,
        override_reason: plan.overrideReason,
        approved_by: plan.approvedBy,
      })
      .eq('id', plan.id)
    if (error) throw new Error(error.message)
  } else {
    const { error } = await db.from('student_fee_plans').insert({
      tenant_id: tenantId,
      student_profile_id: plan.studentProfileId,
      fee_structure_id: plan.structureId || null,
      lines: plan.lines,
      override_reason: plan.overrideReason,
      approved_by: plan.approvedBy,
      effective_from: plan.effectiveFrom,
      effective_to: plan.effectiveTo,
    })
    if (error) throw new Error(error.message)
  }
}

export async function togglePeriodLockInDb(
  periodId: string,
  isLocked: boolean,
  actorName: string,
): Promise<void> {
  const db = client()
  const { error } = await db
    .from('fee_periods')
    .update({
      is_locked: isLocked,
      locked_by: isLocked ? actorName : null,
      locked_at: isLocked ? new Date().toISOString() : null,
    })
    .eq('id', periodId)
  if (error) throw new Error(error.message)
}

export async function issueFeeInvoiceRpc(
  tenantId: string,
  studentProfileId: string,
  periodLabel: string,
  lineItems: InvoiceLineItem[],
  subtotalMinor: number,
  discountMinor: number,
  dueDate: string,
  issuedBy: string,
): Promise<void> {
  const db = client()
  const { error } = await db.rpc('issue_fee_invoice', {
    p_tenant_id: tenantId,
    p_student_profile_id: studentProfileId,
    p_period_label: periodLabel,
    p_line_items: lineItems,
    p_subtotal_minor: subtotalMinor,
    p_discount_minor: discountMinor,
    p_due_date: dueDate,
    p_issued_by: issuedBy,
  })
  if (error) throw new Error(error.message)
}

export async function recordFeePaymentRpc(
  tenantId: string,
  studentProfileId: string,
  idempotencyKey: string,
  amountMinor: number,
  method: PaymentMethod,
  referenceNo: string,
  receivedBy: string,
  allocations: { invoice_id: string; amount_minor: number }[],
): Promise<void> {
  const db = client()
  const { error } = await db.rpc('record_fee_payment', {
    p_tenant_id: tenantId,
    p_student_profile_id: studentProfileId,
    p_idempotency_key: idempotencyKey,
    p_amount_minor: amountMinor,
    p_method: method,
    p_reference_no: referenceNo,
    p_received_by: receivedBy,
    p_allocations: allocations,
  })
  if (error) throw new Error(error.message)
}

export async function reverseFeePaymentRpc(
  tenantId: string,
  paymentId: string,
  actor: string,
  reason: string,
): Promise<void> {
  const db = client()
  const { error } = await db.rpc('reverse_fee_payment', {
    p_tenant_id: tenantId,
    p_payment_id: paymentId,
    p_actor: actor,
    p_reason: reason,
  })
  if (error) throw new Error(error.message)
}

export async function postLedgerAdjustmentRpc(
  tenantId: string,
  studentProfileId: string,
  referenceType: 'discount' | 'late_fine' | 'refund' | 'adjustment',
  amountMinor: number,
  description: string,
  createdBy: string,
  thresholdMinor: number,
): Promise<void> {
  const db = client()
  const { error } = await db.rpc('post_ledger_adjustment', {
    p_tenant_id: tenantId,
    p_student_profile_id: studentProfileId,
    p_reference_type: referenceType,
    p_amount_minor: amountMinor,
    p_description: description,
    p_created_by: createdBy,
    p_threshold_minor: thresholdMinor,
  })
  if (error) throw new Error(error.message)
}

export async function updateTenantCurrencyInDb(
  tenantId: string,
  currencyCode: TenantCurrencyConfig['code'],
  minorUnitName: string,
): Promise<void> {
  const db = client()
  const { error } = await db
    .from('tenants')
    .update({
      currency_code: currencyCode,
      minor_unit_name: minorUnitName,
    })
    .eq('id', tenantId)
  if (error) throw new Error(error.message)
}

export async function seedLiveWorkspaceSampleInDb(
  tenantId: string,
  actorName: string,
): Promise<void> {
  const db = client()

  // Seed guardian + sample students + teacher + structure + initial invoice
  const { data: guardianRow, error: gErr } = await db
    .from('app_users')
    .insert({
      tenant_id: tenantId,
      full_name: 'Faisal Farooq',
      email: 'faisal.farooq@example.com',
      phone: '+92-300-5541209',
      role: 'guardian',
      status: 'active',
    })
    .select('id')
    .single()

  if (gErr) throw new Error(gErr.message)

  const { data: teacherUser, error: tErr } = await db
    .from('app_users')
    .insert({
      tenant_id: tenantId,
      full_name: 'Dr. Tariq Mahmood',
      email: 'tariq.mahmood@institute.edu',
      phone: '+92-301-7765421',
      role: 'teacher',
      status: 'active',
      two_factor_enabled: true,
    })
    .select('id')
    .single()

  if (tErr) throw new Error(tErr.message)

  await db.from('teacher_profiles').insert({
    tenant_id: tenantId,
    user_id: teacherUser.id,
    employee_id: 'EMP-204',
    department: 'Physics & Robotics',
    qualifications: 'PhD Applied Physics',
    subjects: ['Classical Mechanics', 'Robotics Lab'],
    assigned_sections: ['Grade 11-A', 'Grade 12-A'],
    duty_status: 'on_duty',
  })

  const { data: stuUser, error: sErr } = await db
    .from('app_users')
    .insert({
      tenant_id: tenantId,
      full_name: 'Amina Farooq',
      email: 'amina.farooq@institute.edu',
      phone: '+92-300-5541210',
      role: 'student',
      status: 'active',
    })
    .select('id')
    .single()

  if (sErr) throw new Error(sErr.message)

  const { data: spRow, error: spErr } = await db
    .from('student_profiles')
    .insert({
      tenant_id: tenantId,
      user_id: stuUser.id,
      admission_no: 'ADM-2026-4821',
      class_name: 'Grade 11',
      section_name: 'A',
      guardian_user_id: guardianRow.id,
      guardian_name: 'Faisal Farooq',
      guardian_relation: 'Father',
      guardian_phone: '+92-300-5541209',
      guardian_email: 'faisal.farooq@example.com',
      guardian_cnic: '35202-4481920-1',
      status_flag: 'active',
      enrollment_history: ['2026-27: Grade 11-A'],
    })
    .select('id')
    .single()

  if (spErr) throw new Error(spErr.message)

  const { data: heads } = await db
    .from('fee_heads')
    .select('id, name, default_amount_minor')
    .eq('tenant_id', tenantId)
    .limit(2)

  const { data: periods } = await db
    .from('fee_periods')
    .select('label')
    .eq('tenant_id', tenantId)
    .eq('is_locked', false)
    .limit(1)

  if (heads && heads.length > 0) {
    const structLines = heads.map((h) => ({
      feeHeadId: h.id as string,
      headName: h.name as string,
      amountMinor: Number(h.default_amount_minor),
    }))

    const { data: fsRow } = await db
      .from('fee_structures')
      .insert({
        tenant_id: tenantId,
        name: 'Grade 11 Standard Plan',
        class_name: 'Grade 11',
        term: '2026-27',
        frequency: 'monthly',
        lines: structLines,
      })
      .select('id')
      .single()

    await db.from('student_fee_plans').insert({
      tenant_id: tenantId,
      student_profile_id: spRow.id,
      fee_structure_id: fsRow?.id ?? null,
      lines: structLines.map((l) => ({
        ...l,
        baseAmountMinor: l.amountMinor,
        customAmountMinor: l.amountMinor,
        discountType: 'none',
        discountValue: 0,
        discountTag: 'none',
      })),
      override_reason: 'Initial live workspace plan',
      approved_by: actorName,
    })

    const subtotal = structLines.reduce((s, l) => s + l.amountMinor, 0)
    const periodLabel = (periods?.[0]?.label as string | undefined) ?? 'December 2026'
    await issueFeeInvoiceRpc(
      tenantId,
      spRow.id as string,
      periodLabel,
      structLines.map((l) => ({
        feeHeadId: l.feeHeadId,
        headName: l.headName,
        grossMinor: l.amountMinor,
        discountMinor: 0,
        netMinor: l.amountMinor,
      })),
      subtotal,
      0,
      new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
      actorName,
    )
  }

  await insertAuditLogInDb(
    tenantId,
    actorName,
    'SEEDED_LIVE_WORKSPACE',
    'Populated starter guardian, teacher, student profile, fee plan, and invoice.',
  )
}

export async function createTeacherWithProfileInDb(
  tenantId: string,
  user: AppUserRecord,
  profile: TeacherProfileRecord,
  actorName: string,
): Promise<void> {
  const db = client()

  const { data: userRow, error: userErr } = await db
    .from('app_users')
    .insert({
      tenant_id: tenantId,
      full_name: user.fullName,
      email: user.email,
      phone: user.phone,
      role: 'teacher',
      status: user.status,
    })
    .select('id')
    .single()

  if (userErr) throw new Error(userErr.message)

  const { error: tpErr } = await db.from('teacher_profiles').insert({
    tenant_id: tenantId,
    user_id: userRow.id,
    employee_id: profile.employeeId,
    department: profile.department,
    qualifications: profile.qualifications,
    joining_date: profile.joiningDate,
    subjects: profile.subjects,
    assigned_sections: profile.assignedSections,
    documents: profile.documents,
    duty_status: profile.dutyStatus,
  })

  if (tpErr) throw new Error(tpErr.message)

  await db.from('user_audit_logs').insert({
    tenant_id: tenantId,
    actor_name: actorName,
    target_user_id: userRow.id,
    action: 'CREATED_TEACHER_PROFILE',
    note: `${user.fullName} (${profile.employeeId})`,
  })
}
