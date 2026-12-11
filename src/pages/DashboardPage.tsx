import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CoursesPanel } from '../components/dashboard/CoursesPanel.tsx'
import { OverviewPanel } from '../components/dashboard/OverviewPanel.tsx'
import { QueriesPanel } from '../components/dashboard/QueriesPanel.tsx'
import { SettingsPanel } from '../components/dashboard/SettingsPanel.tsx'
import { StudentsPanel } from '../components/dashboard/StudentsPanel.tsx'
import { TeachersPanel } from '../components/dashboard/TeachersPanel.tsx'
import { useAuth } from '../context/authTypes.ts'
import {
  DEMO_INSTITUTE_DATA,
  DEMO_INSTITUTE_INFO,
} from '../data/dashboardDemoData.ts'
import {
  deleteStudentInDb,
  fetchInstituteBundle,
  insertCampusQuery,
  insertCourse,
  insertStudent,
  insertTeacher,
  updateCourseStatusInDb,
  updateQueryStatusInDb,
  updateStudentStatusInDb,
  updateTeacherStatusInDb,
} from '../services/instituteApi.ts'
import type {
  CampusQueryRecord,
  CourseRecord,
  CourseStatus,
  DashboardSection,
  InstituteBundle,
  QueryCategory,
  QueryPriority,
  QueryStatus,
  StudentRecord,
  StudentStatus,
  TeacherRecord,
  TeacherStatus,
} from '../types/dashboard.ts'

const SECTION_META: Record<
  DashboardSection,
  { label: string; title: string; subtitle: string }
> = {
  overview: {
    label: 'Overview',
    title: 'Institution Overview',
    subtitle: 'Daily snapshot of students, faculty, courses, and open queries.',
  },
  students: {
    label: 'Students',
    title: 'Student Management',
    subtitle: 'Enroll learners, track attendance, and update academic standing.',
  },
  teachers: {
    label: 'Teachers',
    title: 'Faculty Directory',
    subtitle: 'Manage instructors, department assignments, and duty availability.',
  },
  courses: {
    label: 'Courses',
    title: 'Courses & Sections',
    subtitle: 'Organize active classes and assign faculty instructors.',
  },
  queries: {
    label: 'Queries & Support',
    title: 'Campus Query Desk',
    subtitle:
      'Resolve student, faculty, and admissions queries or escalate to Super Admin.',
  },
  settings: {
    label: 'Settings',
    title: 'Workspace Settings',
    subtitle: 'Institution identity, tenant ID, and Supabase connection details.',
  },
}

export function DashboardPage() {
  const { user, profile, loading: authLoading, signOut } = useAuth()
  const [section, setSection] = useState<DashboardSection>('overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [demoBundle, setDemoBundle] =
    useState<InstituteBundle>(DEMO_INSTITUTE_DATA)
  const [liveState, setLiveState] = useState<{
    tenantId: string
    bundle: InstituteBundle | null
    error: string | null
  } | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const liveTenantId = profile?.tenant_id ?? null
  const activeLiveState =
    user && liveTenantId && liveState?.tenantId === liveTenantId
      ? liveState
      : null
  const dataLoading = Boolean(!authLoading && user && liveTenantId && !activeLiveState)
  const dbFallbackReason = activeLiveState?.error ?? null
  const isLiveMode = Boolean(
    user && liveTenantId && activeLiveState?.bundle && !dbFallbackReason,
  )
  const bundle =
    isLiveMode && activeLiveState?.bundle ? activeLiveState.bundle : demoBundle

  const instituteName =
    profile?.tenant?.name ??
    (user ? 'Your Education System' : DEMO_INSTITUTE_INFO.name)
  const instituteSlug = profile?.tenant?.slug ?? DEMO_INSTITUTE_INFO.slug
  const institutePlan =
    profile?.tenant?.plan_tier ?? DEMO_INSTITUTE_INFO.plan_tier

  useEffect(() => {
    if (authLoading || !user || !liveTenantId) return

    let active = true

    void fetchInstituteBundle(liveTenantId)
      .then((loaded) => {
        if (!active) return
        setLiveState({ tenantId: liveTenantId, bundle: loaded, error: null })
      })
      .catch((err: unknown) => {
        if (!active) return
        const message =
          err instanceof Error ? err.message : 'Unable to reach Supabase tables.'
        setLiveState({ tenantId: liveTenantId, bundle: null, error: message })
      })

    return () => {
      active = false
    }
  }, [authLoading, user, liveTenantId])

  function updateActiveBundle(
    updater: (prev: InstituteBundle) => InstituteBundle,
  ) {
    if (isLiveMode && liveTenantId) {
      setLiveState((prev) =>
        prev && prev.tenantId === liveTenantId && prev.bundle
          ? { ...prev, bundle: updater(prev.bundle) }
          : prev,
      )
    } else {
      setDemoBundle(updater)
    }
  }

  async function handleAddStudent(payload: Omit<StudentRecord, 'id'>) {
    setBusy(true)
    setActionError(null)
    try {
      if (isLiveMode && liveTenantId) {
        const created = await insertStudent(liveTenantId, payload)
        updateActiveBundle((prev) => ({
          ...prev,
          students: [created, ...prev.students],
        }))
      } else {
        const localRow: StudentRecord = {
          ...payload,
          id: `stu-${Date.now()}`,
        }
        updateActiveBundle((prev) => ({
          ...prev,
          students: [localRow, ...prev.students],
        }))
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to add student.')
    } finally {
      setBusy(false)
    }
  }

  async function handleUpdateStudentStatus(id: string, status: StudentStatus) {
    setBusy(true)
    setActionError(null)
    try {
      if (isLiveMode) {
        await updateStudentStatusInDb(id, status)
      }
      updateActiveBundle((prev) => ({
        ...prev,
        students: prev.students.map((s) => (s.id === id ? { ...s, status } : s)),
      }))
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update student.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteStudent(id: string) {
    setBusy(true)
    setActionError(null)
    try {
      if (isLiveMode) {
        await deleteStudentInDb(id)
      }
      updateActiveBundle((prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== id),
      }))
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to remove student.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleAddTeacher(payload: Omit<TeacherRecord, 'id'>) {
    setBusy(true)
    setActionError(null)
    try {
      if (isLiveMode && liveTenantId) {
        const created = await insertTeacher(liveTenantId, payload)
        updateActiveBundle((prev) => ({
          ...prev,
          teachers: [created, ...prev.teachers],
        }))
      } else {
        const localRow: TeacherRecord = {
          ...payload,
          id: `fac-${Date.now()}`,
        }
        updateActiveBundle((prev) => ({
          ...prev,
          teachers: [localRow, ...prev.teachers],
        }))
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to add teacher.')
    } finally {
      setBusy(false)
    }
  }

  async function handleUpdateTeacherStatus(id: string, status: TeacherStatus) {
    setBusy(true)
    setActionError(null)
    try {
      if (isLiveMode) {
        await updateTeacherStatusInDb(id, status)
      }
      updateActiveBundle((prev) => ({
        ...prev,
        teachers: prev.teachers.map((t) => (t.id === id ? { ...t, status } : t)),
      }))
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update teacher.',
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleAddCourse(payload: Omit<CourseRecord, 'id'>) {
    setBusy(true)
    setActionError(null)
    try {
      if (isLiveMode && liveTenantId) {
        const created = await insertCourse(liveTenantId, payload)
        updateActiveBundle((prev) => ({
          ...prev,
          courses: [created, ...prev.courses],
        }))
      } else {
        const localRow: CourseRecord = {
          ...payload,
          id: `crs-${Date.now()}`,
        }
        updateActiveBundle((prev) => ({
          ...prev,
          courses: [localRow, ...prev.courses],
        }))
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to add course.')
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
      }
      updateActiveBundle((prev) => ({
        ...prev,
        courses: prev.courses.map((c) => (c.id === id ? { ...c, status } : c)),
      }))
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update course.',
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
        updateActiveBundle((prev) => ({
          ...prev,
          queries: [created, ...prev.queries],
        }))
      } else {
        const localRow: CampusQueryRecord = {
          ...payload,
          id: `qry-${Date.now()}`,
          created_at: new Date().toISOString(),
        }
        updateActiveBundle((prev) => ({
          ...prev,
          queries: [localRow, ...prev.queries],
        }))
      }
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to log query.')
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
      }
      updateActiveBundle((prev) => ({
        ...prev,
        queries: prev.queries.map((q) => (q.id === id ? { ...q, status } : q)),
      }))
    } catch (err: unknown) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update query status.',
      )
    } finally {
      setBusy(false)
    }
  }

  const activeMeta = SECTION_META[section]
  const openQueryCount = bundle.queries.filter(
    (q) => q.status !== 'resolved',
  ).length

  return (
    <div className="dash-shell">
      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="dash-brand-block">
          <Link to="/" className="dash-brand-link">
            <strong>Academe</strong>
            <span>Institute Workspace</span>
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

        <div className="dash-tenant-card">
          <span className="mono-tag">ACTIVE EDUCATION SYSTEM</span>
          <strong>{instituteName}</strong>
          <code>{instituteSlug}.academe.edu</code>
          <span className="dash-plan-chip">{institutePlan}</span>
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
          <Link to="/" className="dash-back-link">
            ← Back to public site
          </Link>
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
              Menu
            </button>
            <div>
              <h1>{activeMeta.title}</h1>
              <p>{activeMeta.subtitle}</p>
            </div>
          </div>

          <div className="dash-topbar-right">
            <span
              className={`status-pill ${
                isLiveMode ? 'status-pill-green' : 'status-pill-amber'
              }`}
            >
              {isLiveMode ? 'Live Supabase' : 'Demo Preview Mode'}
            </span>
            {user ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void signOut()}
              >
                Sign out
              </button>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">
                Log in for live data
              </Link>
            )}
          </div>
        </header>

        <div className="dash-content">
          {!user && (
            <div className="dash-banner" role="status">
              <p>
                <strong>Interactive Preview Mode:</strong> You are exploring{' '}
                {DEMO_INSTITUTE_INFO.name} with local sample data.{' '}
                <Link to="/signup">Create a workspace</Link> or{' '}
                <Link to="/login">log in</Link> with your institute account to
                save changes to Supabase.
              </p>
            </div>
          )}

          {user && !liveTenantId && (
            <div className="dash-banner" role="status">
              <p>
                Signed in as <strong>{user.email}</strong>, but no tenant
                workspace is linked to your profile yet. Run{' '}
                <code>supabase/schema.sql</code> in Supabase SQL Editor and sign
                up an institution account to activate live persistence.
              </p>
            </div>
          )}

          {dbFallbackReason && (
            <div className="dash-banner dash-banner-warn" role="alert">
              <p>
                Supabase query returned: <strong>{dbFallbackReason}</strong>.
                Showing interactive preview records until{' '}
                <code>supabase/schema.sql</code> is applied.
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
              <p className="dash-empty">Loading institute workspace...</p>
            </div>
          ) : section === 'overview' ? (
            <OverviewPanel
              instituteName={instituteName}
              students={bundle.students}
              teachers={bundle.teachers}
              courses={bundle.courses}
              queries={bundle.queries}
              onNavigate={setSection}
            />
          ) : section === 'students' ? (
            <StudentsPanel
              students={bundle.students}
              busy={busy}
              onAddStudent={handleAddStudent}
              onUpdateStatus={handleUpdateStudentStatus}
              onDeleteStudent={handleDeleteStudent}
            />
          ) : section === 'teachers' ? (
            <TeachersPanel
              teachers={bundle.teachers}
              busy={busy}
              onAddTeacher={handleAddTeacher}
              onUpdateStatus={handleUpdateTeacherStatus}
            />
          ) : section === 'courses' ? (
            <CoursesPanel
              courses={bundle.courses}
              teachers={bundle.teachers}
              busy={busy}
              onAddCourse={handleAddCourse}
              onUpdateStatus={handleUpdateCourseStatus}
            />
          ) : section === 'queries' ? (
            <QueriesPanel
              queries={bundle.queries}
              busy={busy}
              onAddQuery={handleAddQuery}
              onUpdateStatus={handleUpdateQueryStatus}
            />
          ) : (
            <SettingsPanel
              instituteName={instituteName}
              slug={instituteSlug}
              planTier={institutePlan}
              tenantId={liveTenantId ?? DEMO_INSTITUTE_INFO.id}
              isDemoMode={!isLiveMode}
              userEmail={user?.email ?? null}
              userRole={profile?.role ?? null}
            />
          )}
        </div>
      </div>
    </div>
  )
}
