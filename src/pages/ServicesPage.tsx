import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SERVICES_CATALOG, type ServiceCategory } from '../data/pagesData.ts'

const FILTER_OPTIONS: { id: ServiceCategory; label: string }[] = [
  { id: 'all', label: 'All Services' },
  { id: 'super-admin', label: 'Super Admin' },
  { id: 'education-systems', label: 'Education Systems' },
  { id: 'onboarding', label: 'Onboarding & API' },
]

export function ServicesPage() {
  const [category, setCategory] = useState<ServiceCategory>('all')

  const visibleServices =
    category === 'all'
      ? SERVICES_CATALOG
      : SERVICES_CATALOG.filter((service) => service.category === category)

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Platform Capabilities &amp; Services</span>
          <h1>Everything required to operate a multi-school LMS business.</h1>
          <p className="page-hero-lead">
            From super-admin tenant provisioning and customer query desks to
            campus-level student, teacher, and coursework workflows, filter the
            capabilities included across the Academe platform.
          </p>

          <div className="filter-bar" role="tablist" aria-label="Filter services">
            {FILTER_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={category === option.id}
                className={category === option.id ? 'active' : ''}
                onClick={() => setCategory(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="services-grid">
            {visibleServices.map((service) => (
              <article key={service.id} className="service-card">
                <div className="arch-card-top">
                  <span
                    className={`status-pill ${
                      service.category === 'super-admin'
                        ? 'status-pill-amber'
                        : 'status-pill-green'
                    }`}
                  >
                    {service.badge}
                  </span>
                </div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <ul className="arch-list">
                  {service.deliverables.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="services-cta-strip">
            <div>
              <h3>Need a custom integration or multi-campus rollout plan?</h3>
              <p>
                Review our licensing tiers or reach out directly to map your
                institution onboarding workflow.
              </p>
            </div>
            <div className="callout-actions">
              <Link to="/pricing" className="btn btn-secondary">
                Compare pricing
              </Link>
              <Link to="/contact" className="btn btn-primary">
                Contact us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
