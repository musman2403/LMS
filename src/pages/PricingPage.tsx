import { PlansSection } from '../components/PlansSection.tsx'
import { FAQ_ITEMS } from '../data/homeData.ts'
import { PLAN_COMPARISON } from '../data/pagesData.ts'

export function PricingPage() {
  return (
    <>
      <section className="page-hero page-hero-compact">
        <div className="container">
          <span className="eyebrow">Transparent Licensing</span>
          <h1>Predictable plans as your education network scales.</h1>
          <p className="page-hero-lead">
            Every tier includes isolated tenant workspaces, student and teacher
            management, and super-admin customer oversight. Choose annual
            billing for 20% savings or scale to enterprise licensing.
          </p>
        </div>
      </section>

      <PlansSection linkToContact />

      <section className="page-section page-section-tinted">
        <div className="container">
          <div className="section-intro">
            <span className="eyebrow">Plan Comparison</span>
            <h2>Compare limits and governance capabilities side by side.</h2>
          </div>

          <div className="table-wrap">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th scope="col">Capability</th>
                  <th scope="col">Single Campus</th>
                  <th scope="col">Multi-Campus Network</th>
                  <th scope="col">Enterprise SaaS</th>
                </tr>
              </thead>
              <tbody>
                {PLAN_COMPARISON.map((row) => (
                  <tr key={row.feature}>
                    <th scope="row">{row.feature}</th>
                    <td>{row.campus}</td>
                    <td>{row.district}</td>
                    <td>{row.enterprise}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="section-intro">
            <span className="eyebrow">Licensing Answers</span>
            <h2>Frequently asked questions about plans and tenant limits.</h2>
          </div>
          <div className="pricing-faq-grid">
            {FAQ_ITEMS.map((item) => (
              <article key={item.id} className="principle-card">
                <h3>{item.question}</h3>
                <p>{item.answer}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
