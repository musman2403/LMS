import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SettingsPanel } from '../components/dashboard/SettingsPanel.tsx'
import { SimpleAnnouncements } from '../components/dashboard/SimpleAnnouncements.tsx'
import { SimpleAttendance } from '../components/dashboard/SimpleAttendance.tsx'
import { SimpleCourses } from '../components/dashboard/SimpleCourses.tsx'
import { SimpleFees } from '../components/dashboard/SimpleFees.tsx'
import { SimpleGuardians } from '../components/dashboard/SimpleGuardians.tsx'
import { SimpleLedger } from '../components/dashboard/SimpleLedger.tsx'
import { SimpleOverview } from '../components/dashboard/SimpleOverview.tsx'
import { SimpleQueries } from '../components/dashboard/SimpleQueries.tsx'
import { SimpleStaff } from '../components/dashboard/SimpleStaff.tsx'
import { SimpleStudents } from '../components/dashboard/SimpleStudents.tsx'
import { SimpleTeachers } from '../components/dashboard/SimpleTeachers.tsx'
import { useAuth } from '../context/authTypes.ts'
import type { LmsRole } from '../context/authTypes.ts'
import {
  DEMO_INSTITUTE_DATA,
  DEMO_INSTITUTE_INFO,
} from '../data/dashboardDemoData.ts'
import { DEMO_FEE_MODULE } from '../data/feesDemoData.ts'
import {
  DEMO_PERMISSION_MATRIX,
  DEMO_STUDENT_PROFILES,
  DEMO_TEACHER_PROFILES,
  DEMO_USERS,
} from '../data/usersDemoData.ts'
import {
  fetchInstituteBundle,
  insertAnnouncement,
  insertCampusQuery,
  insertCourse,
  updateCourseStatusInDb,
  updateQueryStatusInDb,
} from '../services/instituteApi.ts'
import {
  calculatePlanLineSummary,
  isPeriodLocked,
  issueInvoicesInBundle,
  postAdjustmentEntryInBundle,
  postPaymentInBundle,
  reversePaymentInBundle,
} from '../services/ledgerService.ts'
import {
  createStudentWithProfileInDb,
  createTeacherWithProfileInDb,
  fetchLivePhase2Data,
  insertAuditLogInDb,
  issueFeeInvoiceRpc,
  postLedgerAdjustmentRpc,
  recordFeePaymentRpc,
  reverseFeePaymentRpc,
  seedLiveWorkspaceSampleInDb,
  togglePermissionInDb,
  updateAppUserInDb,
  updateStudentProfileInDb,
  updateTeacherProfileInDb,
  updateTenantCurrencyInDb,
  upsertStudentFeePlanInDb,
  type LivePhase2Payload,
} from '../services/phase2Api.ts'
import type {
  AnnouncementRecord,
  CampusQueryRecord,
  CourseRecord,
  CourseStatus,
  DashboardSection,
  InstituteBundle,
  QueryCategory,
  QueryPriority,
  QueryStatus,
} from '../types/dashboard.ts'
import type {
  FeeModuleBundle,
  PaymentMethod,
  StudentFeePlan,
} from '../types/fees.ts'
import type {
  AppUserRecord,
  RolePermissionEntry,
  StudentProfileRecord,
  TeacherProfileRecord,
  UserAccountStatus,
} from '../types/users.ts'
import { TENANT_CURRENCIES, type TenantCurrencyConfig } from '../utils/money.ts'
import { LANGUAGES, TRANSLATIONS, type AppLanguage } from '../utils/i18n.ts'

export function DashboardPage() {
  const navigate = useNavigate()
  const {
    user,
    profile,
    isAuthenticated,
    isTestSession,
    loading: authLoading,
    signOut,
  } = useAuth()

  const handleSignOut = async () => {
    try {
      await signOut()
    } finally {
      navigate('/')
    }
  }

  const [section, setSection] = useState<DashboardSection>('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [language, setLanguage] = useState<AppLanguage>(() => {
    const saved = localStorage.getItem('academe_lang') as AppLanguage
    return saved && LANGUAGES[saved] ? saved : 'en'
  })

  const t = TRANSLATIONS[language]

  const SECTION_META: Record<
    DashboardSection,
    { label: string; title: string; subtitle: string }
  > = {
    overview: {
      label: t.overview,
      title: t.overview,
      subtitle: t.overview_sub,
    },
    students: {
      label: t.students,
      title: t.students,
      subtitle: t.students_sub,
    },
    teachers: {
      label: t.teachers,
      title: t.teachers,
      subtitle: t.teachers_sub,
    },
    guardians: {
      label: t.guardians,
      title: t.guardians,
      subtitle: t.guardians_sub,
    },
    courses: {
      label: t.courses,
      title: t.courses,
      subtitle: t.courses_sub,
    },
    attendance: {
      label: t.attendance,
      title: t.attendance,
      subtitle: t.attendance_sub,
    },
    fees: {
      label: t.fees,
      title: t.fees,
      subtitle: t.fees_sub,
    },
    ledger: {
      label: t.ledger,
      title: t.ledger,
      subtitle: t.ledger_sub,
    },
    staff: {
      label: t.staff,
      title: t.staff,
      subtitle: t.staff_sub,
    },
    announcements: {
      label: t.announcements,
      title: t.announcements,
      subtitle: t.announcements_sub,
    },
    queries: {
      label: t.queries,
      title: t.queries,
      subtitle: t.queries_sub,
    },
    settings: {
      label: t.settings,
      title: t.settings,
      subtitle: t.settings_sub,
    },
  }

  const [demoBundle, setDemoBundle] =
    useState<InstituteBundle>(DEMO_INSTITUTE_DATA)
  const [demoUsers, setDemoUsers] = useState<AppUserRecord[]>(DEMO_USERS)
  const [demoStudents, setDemoStudents] = useState<StudentProfileRecord[]>(
    DEMO_STUDENT_PROFILES,
  )
  const [demoTeachers, setDemoTeachers] = useState<TeacherProfileRecord[]>(
    DEMO_TEACHER_PROFILES,
  )
  const [demoPermissions, setDemoPermissions] = useState<
    RolePermissionEntry[]
  >(DEMO_PERMISSION_MATRIX)
  const [demoFeeBundle, setDemoFeeBundle] =
    useState<FeeModuleBundle>(DEMO_FEE_MODULE)

  const [liveState, setLiveState] = useState<{
    tenantId: string
    academic: InstituteBundle | null
    phase2: LivePhase2Payload | null
    error: string | null
  } | null>(null)

  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const liveTenantId =
    !isTestSession && user ? (profile?.tenant_id ?? null) : null
  const tenantCurrency =
    (profile?.tenant?.currency_code as
      | TenantCurrencyConfig['code']
      | undefined) ?? 'PKR'

  const activeLiveState =
    user && liveTenantId && liveState?.tenantId === liveTenantId
      ? liveState
      : null
  const dataLoading = Boolean(
    !authLoading && user && liveTenantId && !activeLiveState,
  )
  const dbFallbackReason = activeLiveState?.error ?? null
  const isLiveMode = Boolean(
    user &&
      liveTenantId &&
      activeLiveState?.academic &&
      activeLiveState?.phase2 &&
      !dbFallbackReason,
  )

  const bundle =
    isLiveMode && activeLiveState?.academic
      ? activeLiveState.academic
      : demoBundle
  const users =
    isLiveMode && activeLiveState?.phase2 ? activeLiveState.phase2.users : demoUsers
  const studentProfiles =
    isLiveMode && activeLiveState?.phase2
      ? activeLiveState.phase2.studentProfiles
      : demoStudents
  const teacherProfiles =
    isLiveMode && activeLiveState?.phase2
      ? activeLiveState.phase2.teacherProfiles
      : demoTeachers
  const permissions =
    isLiveMode && activeLiveState?.phase2
      ? activeLiveState.phase2.permissions
      : demoPermissions
  const feeBundle =
    isLiveMode && activeLiveState?.phase2
      ? activeLiveState.phase2.feeBundle
      : demoFeeBundle

  const metadataInstitutionName =
    typeof user?.user_metadata?.institution_name === 'string' &&
    user.user_metadata.institution_name.trim()
      ? user.user_metadata.institution_name.trim()
      : null
  const metadataSlug =
    typeof user?.user_metadata?.workspace_slug === 'string' &&
    user.user_metadata.workspace_slug.trim()
      ? user.user_metadata.workspace_slug.trim()
      : null

  const instituteName =
    profile?.tenant?.name ?? metadataInstitutionName ?? DEMO_INSTITUTE_INFO.name
  const instituteSlug =
    profile?.tenant?.slug ?? metadataSlug ?? DEMO_INSTITUTE_INFO.slug
  const institutePlan =
    profile?.tenant?.plan_tier ?? DEMO_INSTITUTE_INFO.plan_tier
  const actorName =
    profile?.full_name ?? user?.email ?? 'Institute Administrator'

  const reloadLiveWorkspace = useCallback(async () => {
    if (!user || !liveTenantId) return
    try {
      const [academic, phase2] = await Promise.all([
        fetchInstituteBundle(liveTenantId),
        fetchLivePhase2Data(liveTenantId, tenantCurrency),
      ])
      setLiveState({ tenantId: liveTenantId, academic, phase2, error: null })
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach Supabase tables.'
      setLiveState({
        tenantId: liveTenantId,
        academic: null,
        phase2: null,
        error: message,
      })
    }
  }, [user, liveTenantId, tenantCurrency])

  useEffect(() => {
    if (authLoading || !user || !liveTenantId) return

    let active = true
    void Promise.all([
      fetchInstituteBundle(liveTenantId),
      fetchLivePhase2Data(liveTenantId, tenantCurrency),
    ])
      .then(([academic, phase2]) => {
        if (!active) return
        setLiveState({ tenantId: liveTenantId, academic, phase2, error: null })
      })
      .catch((err: unknown) => {
        if (!active) return
        const message =
          err instanceof Error ? err.message : 'Unable to reach Supabase tables.'
        setLiveState({
          tenantId: liveTenantId,
          academic: null,
          phase2: null,
          error: message,
        })
      })

    return () => {
      active = false
    }
  }, [authLoading, user, liveTenantId, tenantCurrency])

  async function handleSeedLiveStarter() {
    if (!liveTenantId) return
    setBusy(true)
    setActionError(null)
    try {
      await seedLiveWorkspaceSampleInDb(liveTenantId, actorName)
      await reloadLiveWorkspace()
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to add sample records.',
      )
    } finally {
      setBusy(false)
    }
  }

  function handleAddStudent(
    newUser: AppUserRecord,
    newProfile: StudentProfileRecord,
  ) {
    if (isLiveMode && liveTenantId) {
      setBusy(true)
      void createStudentWithProfileInDb(
        liveTenantId,
        newUser,
        newProfile,
        actorName,
      )
        .then(() => reloadLiveWorkspace())
        .catch((err: unknown) =>
          setActionError(
            err instanceof Error ? err.message : 'Failed to add student.',
          ),
        )
        .finally(() => setBusy(false))
      return
    }
    setDemoUsers((prev) => [newUser, ...prev])
    setDemoStudents((prev) => [newProfile, ...prev])
  }

  function handleUpdateStudentStatus(
    id: string,
    statusFlag: StudentProfileRecord['statusFlag'],
  ) {
    if (isLiveMode) {
      void updateStudentProfileInDb(id, { statusFlag })
        .then(() => reloadLiveWorkspace())
        .catch((err: unknown) =>
          setActionError(
            err instanceof Error ? err.message : 'Failed to update student.',
          ),
        )
      return
    }
    setDemoStudents((prev) =>
      prev.map((s) => (s.id === id ? { ...s, statusFlag } : s)),
    )
  }

  function handleAddTeacher(
    newUser: AppUserRecord,
    newProfile: TeacherProfileRecord,
  ) {
    if (isLiveMode && liveTenantId) {
      setBusy(true)
      void createTeacherWithProfileInDb(
        liveTenantId,
        newUser,
        newProfile,
        actorName,
      )
        .then(() => reloadLiveWorkspace())
        .catch((err: unknown) =>
          setActionError(
            err instanceof Error ? err.message : 'Failed to add teacher.',
          ),
        )
        .finally(() => setBusy(false))
      return
    }
    setDemoUsers((prev) => [newUser, ...prev])
    setDemoTeachers((prev) => [newProfile, ...prev])
  }

  function handleUpdateTeacherStatus(
    id: string,
    dutyStatus: TeacherProfileRecord['dutyStatus'],
  ) {
    if (isLiveMode) {
      void updateTeacherProfileInDb(id, { dutyStatus })
        .then(() => reloadLiveWorkspace())
        .catch((err: unknown) =>
          setActionError(
            err instanceof Error ? err.message : 'Failed to update teacher.',
          ),
        )
      return
    }
    setDemoTeachers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, dutyStatus } : t)),
    )
  }

  function handleUpdateUserStatus(id: string, status: UserAccountStatus) {
    if (isLiveMode) {
      void updateAppUserInDb(id, { status })
        .then(() => reloadLiveWorkspace())
        .catch((err: unknown) =>
          setActionError(
            err instanceof Error ? err.message : 'Failed to update user.',
          ),
        )
      return
    }
    setDemoUsers((prev) =>
      prev.map((u) => (u.id === id ? { ...u, status } : u)),
    )
  }

  function handleTogglePermission(
    roleKey: string,
    field: keyof Omit<RolePermissionEntry, 'roleKey' | 'roleLabel'>,
  ) {
    const current = permissions.find((r) => r.roleKey === roleKey)
    if (!current) return
    const updatedRow = { ...current, [field]: !current[field] }

    if (isLiveMode && liveTenantId) {
      void togglePermissionInDb(liveTenantId, updatedRow)
        .then(() =>
          insertAuditLogInDb(
            liveTenantId,
            actorName,
            'UPDATED_PERMISSION_MATRIX',
            `${roleKey}: toggled ${field}`,
          ),
        )
        .then(() => reloadLiveWorkspace())
        .catch((err: unknown) =>
          setActionError(
            err instanceof Error ? err.message : 'Failed to update permission.',
          ),
        )
      return
    }
    setDemoPermissions((prev) =>
      prev.map((row) => (row.roleKey === roleKey ? updatedRow : row)),
    )
  }

  async function handleSaveStudentPlan(plan: StudentFeePlan) {
    if (isLiveMode && liveTenantId) {
      setBusy(true)
      try {
        await upsertStudentFeePlanInDb(liveTenantId, plan)
        await reloadLiveWorkspace()
      } finally {
        setBusy(false)
      }
      return
    }
    setDemoFeeBundle((prev) => {
      const exists = prev.studentPlans.some((p) => p.id === plan.id)
      return {
        ...prev,
        studentPlans: exists
          ? prev.studentPlans.map((p) => (p.id === plan.id ? plan : p))
          : [plan, ...prev.studentPlans],
      }
    })
  }

  async function handleIssueInvoices(params: {
    targets: { studentProfileId: string; plan: StudentFeePlan }[]
    periodLabel: string
    dueDate: string
  }): Promise<string | null> {
    if (isLiveMode && liveTenantId) {
      if (isPeriodLocked(feeBundle, params.periodLabel)) {
        throw new Error(`Billing period "${params.periodLabel}" is locked.`)
      }
      setBusy(true)
      try {
        let count = 0
        for (const target of params.targets) {
          const summary = calculatePlanLineSummary(target.plan)
          if (summary.totalMinor <= 0) continue
          await issueFeeInvoiceRpc(
            liveTenantId,
            target.studentProfileId,
            params.periodLabel,
            summary.lineItems,
            summary.subtotalMinor,
            summary.discountMinor,
            params.dueDate,
            actorName,
          )
          count += 1
        }
        await reloadLiveWorkspace()
        return `Issued ${count} invoice(s) for ${params.periodLabel}.`
      } finally {
        setBusy(false)
      }
    }

    const result = issueInvoicesInBundle(
      demoFeeBundle,
      params.targets,
      params.periodLabel,
      params.dueDate,
      actorName,
    )
    if (result.error) throw new Error(result.error)
    setDemoFeeBundle(result.nextBundle)
    return `Issued ${result.issuedCount} invoice(s) for ${params.periodLabel}.`
  }

  async function handlePostPayment(params: {
    studentProfileId: string
    amountMinor: number
    method: PaymentMethod
    referenceNo: string
    idempotencyKey: string
    selectedInvoiceIds: string[]
  }): Promise<string | null> {
    if (isLiveMode && liveTenantId) {
      setBusy(true)
      try {
        let remaining = params.amountMinor
        const allocations: { invoice_id: string; amount_minor: number }[] = []
        for (const inv of feeBundle.invoices) {
          if (
            inv.studentProfileId !== params.studentProfileId ||
            inv.status === 'paid' ||
            inv.status === 'cancelled' ||
            remaining <= 0
          ) {
            continue
          }
          if (
            params.selectedInvoiceIds.length > 0 &&
            !params.selectedInvoiceIds.includes(inv.id)
          ) {
            continue
          }
          const due = Math.max(0, inv.totalMinor - inv.paidMinor)
          if (due <= 0) continue
          const applied = Math.min(due, remaining)
          remaining -= applied
          allocations.push({ invoice_id: inv.id, amount_minor: applied })
        }

        await recordFeePaymentRpc(
          liveTenantId,
          params.studentProfileId,
          params.idempotencyKey,
          params.amountMinor,
          params.method,
          params.referenceNo,
          actorName,
          allocations,
        )
        await reloadLiveWorkspace()
        return 'Payment recorded and receipt issued.'
      } finally {
        setBusy(false)
      }
    }

    const result = postPaymentInBundle(demoFeeBundle, {
      ...params,
      receivedBy: actorName,
    })
    if (result.error) throw new Error(result.error)
    setDemoFeeBundle(result.nextBundle)
    return `Payment recorded (${result.payment?.receiptNumber}).`
  }

  async function handleReversePayment(paymentId: string): Promise<string | null> {
    if (isLiveMode && liveTenantId) {
      setBusy(true)
      try {
        await reverseFeePaymentRpc(
          liveTenantId,
          paymentId,
          actorName,
          'Reversed by administrator',
        )
        await reloadLiveWorkspace()
        return 'Payment reversed in ledger.'
      } finally {
        setBusy(false)
      }
    }

    const result = reversePaymentInBundle(
      demoFeeBundle,
      paymentId,
      actorName,
      'Reversed by administrator',
    )
    if (result.error) throw new Error(result.error)
    setDemoFeeBundle(result.nextBundle)
    return 'Payment reversed in ledger.'
  }

  async function handlePostAdjustment(params: {
    studentProfileId: string
    referenceType: 'discount' | 'late_fine' | 'refund' | 'adjustment'
    amountMinor: number
    description: string
  }) {
    if (isLiveMode && liveTenantId) {
      setBusy(true)
      try {
        await postLedgerAdjustmentRpc(
          liveTenantId,
          params.studentProfileId,
          params.referenceType,
          params.amountMinor,
          params.description,
          actorName,
          feeBundle.secondApprovalThresholdMinor,
        )
        await reloadLiveWorkspace()
      } finally {
        setBusy(false)
      }
      return
    }
    setDemoFeeBundle((prev) =>
      postAdjustmentEntryInBundle(prev, {
        ...params,
        createdBy: actorName,
      }),
    )
  }

  async function handleAddCourse(payload: Omit<CourseRecord, 'id'>) {
    setBusy(true)
    setActionError(null)
    try {
      if (isLiveMode && liveTenantId) {
        const created = await insertCourse(liveTenantId, payload)
        setLiveState((prev) =>
          prev && prev.academic
            ? {
                ...prev,
                academic: {
                  ...prev.academic,
                  courses: [created, ...prev.academic.courses],
                },
              }
            : prev,
        )
      } else {
        setDemoBundle((prev) => ({
          ...prev,
          courses: [{ ...payload, id: `crs-${Date.now()}` }, ...prev.courses],
        }))
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to add class.')
    } finally {
      setBusy(false)
    }
  }

  async function handleUpdateCourseStatus(id: string, status: CourseStatus) {
    setBusy(true)
    setActionError(null)
    try {
      if (isLiveMode) {
        await updateCourseStatusInDb(id, status)
        await reloadLiveWorkspace()
      } else {
        setDemoBundle((prev) => ({
          ...prev,
          courses: prev.courses.map((c) => (c.id === id ? { ...c, status } : c)),
        }))
      }
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update class.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleAddAnnouncement(
    payload: Omit<AnnouncementRecord, 'id' | 'created_at'>,
  ) {
    setBusy(true)
    setActionError(null)
    try {
      if (isLiveMode && liveTenantId) {
        const created = await insertAnnouncement(liveTenantId, payload)
        setLiveState((prev) =>
          prev && prev.academic
            ? {
                ...prev,
                academic: {
                  ...prev.academic,
                  announcements: [created, ...prev.academic.announcements],
                },
              }
            : prev,
        )
      } else {
        setDemoBundle((prev) => ({
          ...prev,
          announcements: [
            {
              ...payload,
              id: `ann-${Date.now()}`,
              created_at: new Date().toISOString(),
            },
            ...prev.announcements,
          ],
        }))
      }
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to post announcement.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleAddQuery(payload: {
    query_code: string
    title: string
    submitted_by: string
    category: QueryCategory
    priority: QueryPriority
    status: QueryStatus
    notes: string | null
  }) {
    setBusy(true)
    setActionError(null)
    try {
      if (isLiveMode && liveTenantId) {
        const created = await insertCampusQuery(liveTenantId, payload)
        setLiveState((prev) =>
          prev && prev.academic
            ? {
                ...prev,
                academic: {
                  ...prev.academic,
                  queries: [created, ...prev.academic.queries],
                },
              }
            : prev,
        )
      } else {
        const localRow: CampusQueryRecord = {
          ...payload,
          id: `qry-${Date.now()}`,
          created_at: new Date().toISOString(),
        }
        setDemoBundle((prev) => ({
          ...prev,
          queries: [localRow, ...prev.queries],
        }))
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to save query.')
    } finally {
      setBusy(false)
    }
  }

  async function handleUpdateQueryStatus(id: string, status: QueryStatus) {
    setBusy(true)
    setActionError(null)
    try {
      if (isLiveMode) {
        await updateQueryStatusInDb(id, status)
        await reloadLiveWorkspace()
      } else {
        setDemoBundle((prev) => ({
          ...prev,
          queries: prev.queries.map((q) => (q.id === id ? { ...q, status } : q)),
        }))
      }
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update query.',
      )
    } finally {
      setBusy(false)
    }
  }

  function handleChangeCurrency(currencyCode: TenantCurrencyConfig['code']) {
    if (isLiveMode && liveTenantId) {
      const cfg = TENANT_CURRENCIES[currencyCode]
      void updateTenantCurrencyInDb(liveTenantId, currencyCode, cfg.minorUnitName)
        .then(() => reloadLiveWorkspace())
        .catch((err: unknown) =>
          setActionError(
            err instanceof Error ? err.message : 'Failed to update currency.',
          ),
        )
      return
    }
    setDemoFeeBundle((prev) => ({ ...prev, currencyCode }))
  }

  function handleLanguageChange(newLang: AppLanguage) {
    setLanguage(newLang)
    localStorage.setItem('academe_lang', newLang)
  }

  // Get role-specific dashboard title
  const getDashboardTitle = (role: LmsRole | undefined) => {
    switch (role) {
      case 'super_admin':
      case 'institution_admin':
        return t.admin_dashboard_title || 'Admin Dashboard'
      case 'teacher':
        return t.teacher_dashboard_title || 'Teacher Dashboard'
      case 'student':
        return t.student_dashboard_title || 'Student Dashboard'
      default:
        return t.admin_dashboard_title || 'Admin Dashboard'
    }
  }

  const dashboardTitle = getDashboardTitle(profile?.role)
  const activeMeta = SECTION_META[section]
  const openQueryCount = bundle.queries.filter((q) => q.status !== 'resolved').length

  return (
    <div className="dash-shell" dir={LANGUAGES[language].dir}>
      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="dash-brand-block">
          <Link to="/" className="dash-brand-link">
            <strong>{instituteName}</strong>
            <span>{t.workspace}</span>
          </Link>
          <button
            type="button"
            className="dash-close-sidebar"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            ✕
          </button>
        </div>

        <nav className="dash-nav" aria-label="Institute navigation">
          {(Object.keys(SECTION_META) as DashboardSection[]).map((key) => (
            <button
              key={key}
              type="button"
              className={`dash-nav-item ${section === key ? 'active' : ''}`}
              onClick={() => {
                setSection(key)
                setSidebarOpen(false)
              }}
            >
              <span>{SECTION_META[key].label}</span>
              {key === 'queries' && openQueryCount > 0 && (
                <span className="dash-count-badge">{openQueryCount}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="dash-sidebar-footer">
          {isAuthenticated ? (
            <button
              type="button"
              className="dash-signout-btn"
              onClick={() => void handleSignOut()}
            >
              {t.sign_out}
            </button>
          ) : (
            <Link to="/login" className="dash-signout-btn">
              {t.log_in}
            </Link>
          )}
        </div>
      </aside>

      <div className="dash-main-area">
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <button
              type="button"
              className="dash-menu-btn"
              aria-label="Open workspace menu"
              onClick={() => setSidebarOpen(true)}
            >
              {t.menu}
            </button>
            <div>
              <h1>{dashboardTitle}</h1>
              <p>{activeMeta.subtitle}</p>
            </div>
          </div>
        </header>

        <div className="dash-content">
          {dbFallbackReason && (
            <div className="dash-banner dash-banner-warn" role="alert">
              <p>
                Database notice: <strong>{dbFallbackReason}</strong>. Showing
                sample workspace data until <code>supabase/schema.sql</code> is
                applied.
              </p>
            </div>
          )}

          {actionError && (
            <div className="form-error" role="alert">
              {actionError}
            </div>
          )}

          {dataLoading ? (
            <div className="dash-panel">
              <p className="dash-empty">{t.loading}</p>
            </div>
          ) : section === 'overview' ? (
            <SimpleOverview
              users={users}
              students={studentProfiles}
              teachers={teacherProfiles}
              courses={bundle.courses}
              queries={bundle.queries}
              feeBundle={feeBundle}
              onNavigate={setSection}
              language={language}
            />
          ) : section === 'students' ? (
            <SimpleStudents
              users={users}
              students={studentProfiles}
              feeBundle={feeBundle}
              busy={busy}
              onAddStudent={handleAddStudent}
              onUpdateStatus={handleUpdateStudentStatus}
              language={language}
            />
          ) : section === 'teachers' ? (
            <SimpleTeachers
              users={users}
              teachers={teacherProfiles}
              busy={busy}
              onAddTeacher={handleAddTeacher}
              onUpdateStatus={handleUpdateTeacherStatus}
              language={language}
            />
          ) : section === 'guardians' ? (
            <SimpleGuardians
              users={users}
              students={studentProfiles}
              feeBundle={feeBundle}
              language={language}
            />
          ) : section === 'courses' ? (
            <SimpleCourses
              courses={bundle.courses}
              teachers={teacherProfiles}
              users={users}
              busy={busy}
              onAddCourse={handleAddCourse}
              onUpdateStatus={handleUpdateCourseStatus}
              language={language}
            />
          ) : section === 'attendance' ? (
            <SimpleAttendance
              attendance={bundle.attendance}
              busy={busy}
              language={language}
            />
          ) : section === 'fees' ? (
            <SimpleFees
              bundle={feeBundle}
              students={studentProfiles}
              users={users}
              actorName={actorName}
              busy={busy}
              onSaveStudentPlan={handleSaveStudentPlan}
              onIssueInvoices={handleIssueInvoices}
              onPostPayment={handlePostPayment}
              onReversePayment={handleReversePayment}
              language={language}
            />
          ) : section === 'ledger' ? (
            <SimpleLedger
              bundle={feeBundle}
              students={studentProfiles}
              users={users}
              busy={busy}
              onPostAdjustment={handlePostAdjustment}
              language={language}
            />
          ) : section === 'staff' ? (
            <SimpleStaff
              users={users}
              permissions={permissions}
              onUpdateUserStatus={handleUpdateUserStatus}
              onTogglePermission={handleTogglePermission}
              language={language}
            />
          ) : section === 'announcements' ? (
            <SimpleAnnouncements
              announcements={bundle.announcements}
              busy={busy}
              onAddAnnouncement={handleAddAnnouncement}
              language={language}
            />
          ) : section === 'queries' ? (
            <SimpleQueries
              queries={bundle.queries}
              busy={busy}
              onAddQuery={handleAddQuery}
              onUpdateStatus={handleUpdateQueryStatus}
              language={language}
            />
          ) : (
            <SettingsPanel
              instituteName={instituteName}
              slug={instituteSlug}
              planTier={institutePlan}
              userEmail={profile?.email ?? user?.email ?? null}
              currencyCode={feeBundle.currencyCode}
              onChangeCurrency={handleChangeCurrency}
              canSeedLive={isLiveMode && studentProfiles.length === 0}
              busy={busy}
              onSeedLiveStarter={handleSeedLiveStarter}
              language={language}
              onLanguageChange={handleLanguageChange}
            />
          )}
        </div>
      </div>
    </div>
  )
}
