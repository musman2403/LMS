import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PLAN_TIERS } from '../data/homeData.ts'

interface PlansSectionProps {
  onSelectPlan?: (planName: string) => void
  linkToContact?: boolean
}

export function PlansSection({
  onSelectPlan,
  linkToContact = false,
}: PlansSectionProps) {
  const [annual, setAnnual] = useState(true)

  return (
    <section id="plans" className="plans-section">
      <div className="container">
        <div className="plans-header">
          <div className="section-intro">
            <span className="eyebrow">Licensing &amp; Tiers</span>
            <h2>Structured for single campuses and multi-school networks.</h2>
          </div>

          <div className="billing-toggle" role="group" aria-label="Billing interval">
            <button
              type="button"
              className={annual ? 'active' : ''}
              onClick={() => setAnnual(true)}
            >
              Annual billing <em>Save 20%</em>
            </button>
            <button
              type="button"
              className={!annual ? 'active' : ''}
              onClick={() => setAnnual(false)}
            >
              Monthly billing
            </button>
          </div>
        </div>

        <div className="plans-grid">
          {PLAN_TIERS.map((tier) => {
            const price = annual ? tier.annualPrice : tier.monthlyPrice
            const ctaClass = `btn ${
              tier.highlighted ? 'btn-primary' : 'btn-secondary'
            } plan-cta`

            return (
              <article
                key={tier.id}
                className={`plan-card ${tier.highlighted ? 'plan-card-featured' : ''}`}
              >
                <div className="plan-head">
                  <h3>{tier.name}</h3>
                  <p>{tier.audience}</p>
                </div>

                <div className="plan-price">
                  {price !== null ? (
                    <>
                      <strong>${price}</strong>
                      <span>{tier.unitLabel}</span>
                    </>
                  ) : (
                    <>
                      <strong>Custom</strong>
                      <span>{tier.unitLabel}</span>
                    </>
                  )}
                </div>

                <ul className="plan-features">
                  {tier.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>

                {linkToContact ? (
                  <Link
                    to={`/contact?plan=${encodeURIComponent(tier.name)}`}
                    className={ctaClass}
                  >
                    {tier.ctaLabel}
                  </Link>
                ) : (
                  <a
                    href="#demo"
                    className={ctaClass}
                    onClick={() => onSelectPlan?.(tier.name)}
                  >
                    {tier.ctaLabel}
                  </a>
                )}
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
