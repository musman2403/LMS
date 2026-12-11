import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SCHOOL_RECORDS, TENANT_ROWS } from '../data/homeData.ts'

type PlaneMode = 'super-admin' | 'school'
type SchoolTab = 'students' | 'teachers' | 'queries'

export function HeroSection() {
  const [plane, setPlane] = useState<PlaneMode>('super-admin')
  const [schoolTab, setSchoolTab] = useState<SchoolTab>('students')

  return (
    <section id="top" className="hero-section">
      <div className="container hero-grid">
        <div className="hero-copy">
          <span className="eyebrow">Multi-Tenant Education Infrastructure</span>
          <h1 className="hero-title">
            One platform for your <em>super admin</em>. Dedicated workspaces for
            every school.
          </h1>
          <p className="hero-lead">
            Academe separates SaaS governance from campus operations. Your
            super-admin team provisions education systems, manages plans, and
            resolves customer queries—while each institution runs students,
            teachers, courses, and daily operations in total isolation.
          </p>

          <div className="hero-cta-row">
            <Link to="/signup" className="btn btn-primary">
              Create institution workspace
            </Link>
            <Link to="/login" className="btn btn-secondary">
              Portal login
            </Link>
          </div>

          <dl className="hero-metrics">
            <div>
              <dt>Tenant Isolation</dt>
              <dd>100% scoped</dd>
            </div>
            <div>
              <dt>Core Surfaces</dt>
              <dd>Public · Admin · Campus</dd>
            </div>
            <div>
              <dt>Setup Window</dt>
              <dd>&lt; 10 min / school</dd>
            </div>
          </dl>
        </div>

        <div className="hero-console" aria-label="Interactive platform preview">
          <div className="console-topbar">
            <div className="console-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <div className="plane-switcher" role="tablist" aria-label="Switch portal preview">
              <button
                type="button"
                role="tab"
                aria-selected={plane === 'super-admin'}
                className={plane === 'super-admin' ? 'active' : ''}
                onClick={() => setPlane('super-admin')}
              >
                Super Admin Plane
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={plane === 'school'}
                className={plane === 'school' ? 'active' : ''}
                onClick={() => setPlane('school')}
              >
                Education System
              </button>
            </div>
          </div>

          {plane === 'super-admin' ? (
            <div className="console-body">
              <div className="console-header-row">
                <div>
                  <span className="console-kicker">GLOBAL CONTROL PLANE</span>
                  <h2>Customer Education Systems</h2>
                </div>
                <span className="status-pill status-pill-green">3 tenants live</span>
              </div>

              <div className="console-kpi-strip">
                <div>
                  <span>Total Students</span>
                  <strong>6,880</strong>
                </div>
                <div>
                  <span>Active Campuses</span>
                  <strong>14</strong>
                </div>
                <div>
                  <span>Customer Queries</span>
                  <strong>7 open</strong>
                </div>
              </div>

              <div className="console-list" role="region" aria-label="Tenant list">
                {TENANT_ROWS.map((tenant) => (
                  <div key={tenant.id} className="console-row">
                    <div>
                      <div className="row-title">
                        <strong>{tenant.name}</strong>
                        <code>{tenant.id}</code>
                      </div>
                      <p className="row-sub">
                        {tenant.domain} · {tenant.students} students ·{' '}
                        {tenant.openQueries} queries
                      </p>
                    </div>
                    <div className="row-badges">
                      <span className="tier-badge">{tenant.plan}</span>
                      <span
                        className={`status-pill ${
                          tenant.status === 'Active'
                            ? 'status-pill-green'
                            : 'status-pill-amber'
                        }`}
                      >
                        {tenant.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="console-body">
              <div className="console-header-row">
                <div>
                  <span className="console-kicker">TEN-104 · NORTHBRIDGE ACADEMY</span>
                  <h2>Institution Workspace</h2>
                </div>
                <span className="status-pill status-pill-green">Fall Term 2026</span>
              </div>

              <div className="subtab-bar" role="tablist" aria-label="School data view">
                {(['students', 'teachers', 'queries'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={schoolTab === tab}
                    className={schoolTab === tab ? 'active' : ''}
                    onClick={() => setSchoolTab(tab)}
                  >
                    {tab === 'students'
                      ? 'Students (1,420)'
                      : tab === 'teachers'
                        ? 'Teachers (86)'
                        : 'Queries (12)'}
                  </button>
                ))}
              </div>

              <div className="console-list">
                {SCHOOL_RECORDS[schoolTab].map((record) => (
                  <div key={record.id} className="console-row">
                    <div>
                      <div className="row-title">
                        <strong>{record.primary}</strong>
                        <code>{record.id}</code>
                      </div>
                      <p className="row-sub">
                        {record.secondary} · {record.meta}
                      </p>
                    </div>
                    <span className="tier-badge">{record.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
