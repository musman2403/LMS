import { Link } from 'react-router-dom'
import { ABOUT_PRINCIPLES } from '../data/pagesData.ts'

export function AboutPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container page-hero-grid">
          <div>
            <span className="eyebrow">About Academe</span>
            <h1>Built for education operators who run more than one campus.</h1>
            <p className="page-hero-lead">
              Most learning platforms assume every installation belongs to a
              single school. Academe was engineered from day one as multi-tenant
              infrastructure—giving platform owners a crisp super-admin plane
              while handing every customer institution its own calm, private
              academic workspace.
            </p>
          </div>
          <aside className="page-summary-card">
            <span className="console-kicker">PLATFORM SNAPSHOT</span>
            <dl className="summary-stats">
              <div>
                <dt>Architecture</dt>
                <dd>Two-tier SaaS</dd>
              </div>
              <div>
                <dt>Data Model</dt>
                <dd>Tenant-isolated</dd>
              </div>
              <div>
                <dt>Core Users</dt>
                <dd>Operators · Schools · Faculty · Students</dd>
              </div>
            </dl>
          </aside>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="section-intro">
            <span className="eyebrow">Our Design Principles</span>
            <h2>Three architectural commitments behind every screen.</h2>
          </div>

          <div className="principles-grid">
            {ABOUT_PRINCIPLES.map((item) => (
              <article key={item.code} className="principle-card">
                <span className="arch-index">{item.code}</span>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="page-section page-section-tinted">
        <div className="container split-callout">
          <div>
            <span className="eyebrow">How It Works Together</span>
            <h2>One platform team, dozens of independent institutions.</h2>
            <p>
              Whether you operate a regional network of private academies, a
              vocational training group, or a B2B EdTech SaaS serving external
              schools, Academe keeps licensing, onboarding, and technical
              queries organized at the top while letting each school manage its
              own students, teachers, and classes without friction.
            </p>
          </div>
          <div className="callout-actions">
            <Link to="/services" className="btn btn-primary">
              Explore our services
            </Link>
            <Link to="/contact" className="btn btn-secondary">
              Talk with our team
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
