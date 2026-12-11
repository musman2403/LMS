import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { isSupabaseConfigured, supabase } from '../lib/supabase.ts'

interface ContactFormState {
  fullName: string
  email: string
  institutionName: string
  inquiryType: string
  planInterest: string
  message: string
}

const VALID_PLANS = ['Single Campus', 'Multi-Campus Network', 'Enterprise SaaS']

export function ContactPage() {
  const [searchParams] = useSearchParams()
  const planParam = searchParams.get('plan') ?? ''
  const initialPlan = VALID_PLANS.includes(planParam)
    ? planParam
    : 'Multi-Campus Network'

  const [form, setForm] = useState<ContactFormState>({
    fullName: '',
    email: '',
    institutionName: '',
    inquiryType: 'New Education System Onboarding',
    planInterest: initialPlan,
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [ticketRef, setTicketRef] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.',
      )
      return
    }
    if (!form.fullName.trim() || !form.email.trim() || !form.message.trim()) {
      setErrorMsg('Please fill in your name, email address, and message.')
      return
    }

    setSubmitting(true)
    setErrorMsg(null)

    const { data, error } = await supabase
      .from('inquiries')
      .insert({
        source: 'contact',
        institution_name: form.institutionName.trim() || null,
        contact_name: form.fullName.trim(),
        email: form.email.trim(),
        inquiry_type: form.inquiryType,
        plan_interest: form.planInterest,
        message: form.message.trim(),
      })
      .select('id')
      .single()

    setSubmitting(false)

    if (error) {
      setErrorMsg(
        `${error.message} — Make sure you ran supabase/schema.sql in your Supabase SQL Editor.`,
      )
      return
    }

    setTicketRef(data.id.slice(0, 8).toUpperCase())
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Contact Us</span>
          <h1>Connect with our onboarding and platform engineering desk.</h1>
          <p className="page-hero-lead">
            Whether you are launching an education-system workspace, evaluating
            super-admin multi-tenancy, or planning a data migration, send your
            query below.
          </p>
        </div>
      </section>

      <section className="page-section">
        <div className="container contact-grid">
          <aside className="contact-channels">
            <article className="channel-card">
              <span className="console-kicker">ONBOARDING DESK</span>
              <h3>New Education Systems</h3>
              <p>
                Walk through tenant setup, CSV roster imports, and role-based
                permissions for your school or college.
              </p>
              <code>onboarding@academe.edu</code>
            </article>

            <article className="channel-card">
              <span className="console-kicker">SUPER ADMIN &amp; ENTERPRISE</span>
              <h3>Platform Operators</h3>
              <p>
                Discuss multi-campus licensing, custom domains, SSO, and
                backend API integration.
              </p>
              <code>architecture@academe.edu</code>
            </article>

            <article className="channel-card">
              <span className="console-kicker">SUPPORT HOURS</span>
              <h3>Query Response SLA</h3>
              <p>
                Monday – Saturday, 09:00 to 19:00 PKT. Escalated tenant queries
                receive priority triage.
              </p>
              <code>Median reply &lt; 4 hours</code>
            </article>
          </aside>

          <div className="demo-card">
            <span className="eyebrow">Send a Message</span>
            <h2>Tell us about your institution or query.</h2>

            {ticketRef ? (
              <div className="demo-success" role="status">
                <span className="status-pill status-pill-green">
                  Saved to Supabase · #{ticketRef}
                </span>
                <h3>Thanks, {form.fullName}. Your inquiry is saved.</h3>
                <p>
                  Topic: <strong>{form.inquiryType}</strong> · Plan:{' '}
                  <strong>{form.planInterest}</strong> · Reply email:{' '}
                  <strong>{form.email}</strong>. Your message is now stored in
                  the <code>inquiries</code> table for Super Admin triage.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setTicketRef(null)
                    setForm((prev) => ({
                      ...prev,
                      fullName: '',
                      email: '',
                      institutionName: '',
                      message: '',
                    }))
                  }}
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form className="demo-form" onSubmit={handleSubmit} noValidate>
                {errorMsg && (
                  <div className="form-error" role="alert">
                    {errorMsg}
                  </div>
                )}

                <div className="form-row">
                  <label>
                    <span>Your name</span>
                    <input
                      type="text"
                      placeholder="e.g. Muhammad Ali"
                      value={form.fullName}
                      onChange={(e) =>
                        setForm({ ...form, fullName: e.target.value })
                      }
                      required
                    />
                  </label>
                  <label>
                    <span>Email address</span>
                    <input
                      type="email"
                      placeholder="you@institution.edu"
                      value={form.email}
                      onChange={(e) =>
                        setForm({ ...form, email: e.target.value })
                      }
                      required
                    />
                  </label>
                </div>

                <div className="form-row">
                  <label>
                    <span>Education system / organization</span>
                    <input
                      type="text"
                      placeholder="e.g. Horizon STEM Network"
                      value={form.institutionName}
                      onChange={(e) =>
                        setForm({ ...form, institutionName: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    <span>Inquiry category</span>
                    <select
                      value={form.inquiryType}
                      onChange={(e) =>
                        setForm({ ...form, inquiryType: e.target.value })
                      }
                    >
                      <option>New Education System Onboarding</option>
                      <option>Super Admin / SaaS Licensing</option>
                      <option>Student &amp; Teacher Data Migration</option>
                      <option>Technical Integration &amp; API</option>
                    </select>
                  </label>
                </div>

                <label>
                  <span>Plan of interest</span>
                  <select
                    value={form.planInterest}
                    onChange={(e) =>
                      setForm({ ...form, planInterest: e.target.value })
                    }
                  >
                    <option>Single Campus</option>
                    <option>Multi-Campus Network</option>
                    <option>Enterprise SaaS</option>
                  </select>
                </label>

                <label>
                  <span>How can we help?</span>
                  <textarea
                    rows={4}
                    placeholder="Share your campus count, student volume, or questions..."
                    value={form.message}
                    onChange={(e) =>
                      setForm({ ...form, message: e.target.value })
                    }
                    required
                  />
                </label>

                <button
                  type="submit"
                  className="btn btn-primary submit-btn"
                  disabled={submitting}
                >
                  {submitting ? 'Sending...' : 'Submit inquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
