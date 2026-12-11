export function PlatformLayers() {
  return (
    <section id="platform" className="platform-section">
      <div className="container">
        <div className="section-intro">
          <span className="eyebrow">Two-Tier Architecture</span>
          <h2>Built around the boundary between platform owner and school.</h2>
          <p>
            Most learning tools collapse everything into one messy admin panel.
            Academe keeps global SaaS operations cleanly separated from the daily
            work of every school, college, or academy on your platform.
          </p>
        </div>

        <div className="architecture-grid">
          <article id="super-admin" className="arch-card arch-card-admin">
            <div className="arch-card-top">
              <span className="arch-index">01 / PLATFORM LAYER</span>
              <span className="status-pill status-pill-amber">Super Admin</span>
            </div>
            <h3>Control every customer education system centrally</h3>
            <p>
              Dedicated to your SaaS operations team. Provision new schools,
              govern subscription limits, track tenant health, and handle
              institutional support requests without touching private academic
              records.
            </p>
            <ul className="arch-list">
              <li>Tenant provisioning, status toggles, and subdomain routing</li>
              <li>Plan tiers, student seat quotas, and storage limits</li>
              <li>Cross-tenant query desk for onboarding and billing support</li>
              <li>Audit logs for suspensions, plan upgrades, and admin invites</li>
            </ul>
          </article>

          <article id="institutions" className="arch-card arch-card-tenant">
            <div className="arch-card-top">
              <span className="arch-index">02 / TENANT LAYER</span>
              <span className="status-pill status-pill-green">Education Systems</span>
            </div>
            <h3>Autonomous campus workspaces for daily academics</h3>
            <p>
              Each customer institution receives an isolated environment to
              manage admissions, faculty assignments, classes, grading, and
              student or guardian inquiries on its own schedule.
            </p>
            <ul className="arch-list">
              <li>Student enrollment, cohort directories, and attendance tracking</li>
              <li>Teacher profiles, department mapping, and section loads</li>
              <li>Course syllabi, assignments, rubrics, and gradebooks</li>
              <li>Internal ticketing to resolve student, parent, and staff queries</li>
            </ul>
          </article>
        </div>

        <div className="isolation-banner">
          <div>
            <span className="mono-tag">SECURITY &amp; TENANT BOUNDARY</span>
            <h3>Strict isolation on every record and request.</h3>
          </div>
          <p>
            Every student, teacher, course, and query is bound to a verified
            institution identifier at the API and database boundary, ensuring
            zero cross-school visibility even as hundreds of organizations share
            one deployment.
          </p>
        </div>
      </div>
    </section>
  )
}
