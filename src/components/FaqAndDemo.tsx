import { useState, type FormEvent } from 'react'
import { FAQ_ITEMS } from '../data/homeData.ts'
import { isSupabaseConfigured, supabase } from '../lib/supabase.ts'

interface FaqAndDemoProps {
  selectedPlan: string
}

interface InquiryState {
  institutionName: string
  contactName: string
  email: string
  role: string
  studentCount: string
  planInterest: string
  notes: string
}

export function FaqAndDemo({ selectedPlan }: FaqAndDemoProps) {
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id)
  const [submitting, setSubmitting] = useState(false)
  const [submittedRef, setSubmittedRef] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [prevSelectedPlan, setPrevSelectedPlan] = useState(selectedPlan)

  const [form, setForm] = useState<InquiryState>({
    institutionName: '',
    contactName: '',
    email: '',
    role: 'Institution Administrator',
    studentCount: '500 - 2,000',
    planInterest: selectedPlan,
    notes: '',
  })

  if (selectedPlan !== prevSelectedPlan) {
    setPrevSelectedPlan(selectedPlan)
    setForm((current) => ({ ...current, planInterest: selectedPlan }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'Supabase is not configured. Check .env for VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.',
      )
      return
    }
    if (
      !form.institutionName.trim() ||
      !form.contactName.trim() ||
      !form.email.trim()
    ) {
      setErrorMsg('Please complete the institution name, your name, and email.')
      return
    }

    setSubmitting(true)
    setErrorMsg(null)

    const { data, error } = await supabase
      .from('inquiries')
      .insert({
        source: 'home_demo',
        institution_name: form.institutionName.trim(),
        contact_name: form.contactName.trim(),
        email: form.email.trim(),
        role: form.role,
        student_count: form.studentCount,
        plan_interest: form.planInterest,
        message: form.notes.trim() || null,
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

    setSubmittedRef(data.id.slice(0, 8).toUpperCase())
  }

  return (
    <section id="faq" className="faq-demo-section">
      <div className="container faq-demo-grid">
        <div className="faq-column">
          <span className="eyebrow">Architecture FAQ</span>
          <h2>Common questions from operators and school leaders.</h2>

          <div className="faq-list">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id
              return (
                <div key={item.id} className="faq-item">
                  <button
                    type="button"
                    className="faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                  >
                    <span>{item.question}</span>
                    <span className="faq-symbol" aria-hidden="true">
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  {isOpen && <p className="faq-answer">{item.answer}</p>}
                </div>
              )
            })}
          </div>
        </div>

        <div id="demo" className="demo-card">
          <span className="eyebrow">Onboard an Institution</span>
          <h2>Request a sandbox or super-admin walkthrough.</h2>
          <p className="demo-sub">
            Share your education system details below to save an onboarding
            request directly into your Supabase Super Admin queue.
          </p>

          {submittedRef ? (
            <div className="demo-success" role="status">
              <span className="status-pill status-pill-green">
                Saved to Supabase · #{submittedRef}
              </span>
              <h3>We saved your onboarding request for {form.institutionName}.</h3>
              <p>
                Selected tier: <strong>{form.planInterest}</strong> · Contact:{' '}
                <strong>{form.email}</strong>. This entry is now stored in the{' '}
                <code>inquiries</code> table.
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setSubmittedRef(null)
                  setForm((prev) => ({
                    ...prev,
                    institutionName: '',
                    contactName: '',
                    email: '',
                    notes: '',
                  }))
                }}
              >
                Submit another request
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
                  <span>Education system / school name</span>
                  <input
                    type="text"
                    placeholder="e.g. Northbridge Academy"
                    value={form.institutionName}
                    onChange={(e) =>
                      setForm({ ...form, institutionName: e.target.value })
                    }
                    required
                  />
                </label>
                <label>
                  <span>Your full name</span>
                  <input
                    type="text"
                    placeholder="e.g. Ayesha Siddiqui"
                    value={form.contactName}
                    onChange={(e) =>
                      setForm({ ...form, contactName: e.target.value })
                    }
                    required
                  />
                </label>
              </div>

              <div className="form-row">
                <label>
                  <span>Work email</span>
                  <input
                    type="email"
                    placeholder="admin@institution.edu"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    required
                  />
                </label>
                <label>
                  <span>Primary role</span>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                  >
                    <option>Institution Administrator</option>
                    <option>Platform / Super Admin Operator</option>
                    <option>Academic Director</option>
                    <option>IT / Systems Lead</option>
                  </select>
                </label>
              </div>

              <div className="form-row">
                <label>
                  <span>Estimated active students</span>
                  <select
                    value={form.studentCount}
                    onChange={(e) =>
                      setForm({ ...form, studentCount: e.target.value })
                    }
                  >
                    <option>Under 500</option>
                    <option>500 - 2,000</option>
                    <option>2,000 - 5,000</option>
                    <option>5,000+</option>
                  </select>
                </label>
                <label>
                  <span>Plan interest</span>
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
              </div>

              <label>
                <span>Key workflows or queries you need to manage</span>
                <textarea
                  rows={3}
                  placeholder="Tell us about student enrollment, faculty management, or multi-branch reporting..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </label>

              <button
                type="submit"
                className="btn btn-primary submit-btn"
                disabled={submitting}
              >
                {submitting ? 'Saving request...' : 'Request onboarding walkthrough'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
