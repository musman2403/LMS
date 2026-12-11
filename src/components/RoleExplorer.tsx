import { useState } from 'react'
import { ROLE_WORKFLOWS } from '../data/homeData.ts'

export function RoleExplorer() {
  const [activeRoleId, setActiveRoleId] = useState<string>(ROLE_WORKFLOWS[0].id)
  const activeRole =
    ROLE_WORKFLOWS.find((role) => role.id === activeRoleId) ?? ROLE_WORKFLOWS[0]

  return (
    <section className="roles-section">
      <div className="container">
        <div className="section-intro">
          <span className="eyebrow">Role-Based Clarity</span>
          <h2>Every stakeholder sees only what belongs to their role.</h2>
          <p>
            Inspect how responsibilities flow from the global super admin down
            to school administrators, teachers, and students.
          </p>
        </div>

        <div className="role-tabs" role="tablist" aria-label="Platform roles">
          {ROLE_WORKFLOWS.map((role) => (
            <button
              key={role.id}
              type="button"
              role="tab"
              aria-selected={role.id === activeRole.id}
              className={`role-tab ${role.id === activeRole.id ? 'active' : ''}`}
              onClick={() => setActiveRoleId(role.id)}
            >
              <span>{role.scope}</span>
              <strong>{role.label}</strong>
            </button>
          ))}
        </div>

        <div className="role-panel" role="tabpanel">
          <div className="role-panel-copy">
            <span className="mono-tag">{activeRole.scope}</span>
            <h3>{activeRole.headline}</h3>
            <p>{activeRole.description}</p>
            <ul className="role-capabilities">
              {activeRole.capabilities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <aside className="role-action-card" aria-label="Sample workflow operation">
            <span className="console-kicker">WORKFLOW SNAPSHOT</span>
            <code className="action-code">{activeRole.sampleAction.code}</code>
            <p className="action-summary">{activeRole.sampleAction.summary}</p>
            <div className="action-outcome">
              <span>Result</span>
              <p>{activeRole.sampleAction.outcome}</p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  )
}
