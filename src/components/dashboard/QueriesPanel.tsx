import { useState, type FormEvent } from 'react'
import type {
  CampusQueryRecord,
  QueryCategory,
  QueryPriority,
  QueryStatus,
} from '../../types/dashboard.ts'

interface QueriesPanelProps {
  queries: CampusQueryRecord[]
  busy: boolean
  onAddQuery: (payload: {
    query_code: string
    title: string
    submitted_by: string
    category: QueryCategory
    priority: QueryPriority
    status: QueryStatus
    notes: string | null
  }) => Promise<void>
  onUpdateStatus: (id: string, status: QueryStatus) => Promise<void>
}

export function QueriesPanel({
  queries,
  busy,
  onAddQuery,
  onUpdateStatus,
}: QueriesPanelProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | QueryStatus>('all')
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [submittedBy, setSubmittedBy] = useState('')
  const [category, setCategory] = useState<QueryCategory>('Academic')
  const [priority, setPriority] = useState<QueryPriority>('normal')
  const [notes, setNotes] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const filtered = queries.filter(
    (q) => statusFilter === 'all' || q.status === statusFilter,
  )

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim() || !submittedBy.trim()) {
      setFormError('Query title and requester are required.')
      return
    }
    setFormError(null)
    await onAddQuery({
      query_code: `QRY-${Math.floor(920 + Math.random() * 900)}`,
      title: title.trim(),
      submitted_by: submittedBy.trim(),
      category,
      priority,
      status: 'open',
      notes: notes.trim() || null,
    })
    setTitle('')
    setSubmittedBy('')
    setNotes('')
    setShowForm(false)
  }

  return (
    <div className="dash-stack">
      <div className="dash-toolbar">
        <div className="filter-bar dash-filter-bar" role="tablist">
          {(['all', 'open', 'in_review', 'resolved'] as const).map((status) => (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={statusFilter === status}
              className={statusFilter === status ? 'active' : ''}
              onClick={() => setStatusFilter(status)}
            >
              {status === 'all'
                ? 'All'
                : status === 'in_review'
                  ? 'In Review'
                  : status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setShowForm((prev) => !prev)}
        >
          {showForm ? 'Close form' : '+ Log query'}
        </button>
      </div>

      {showForm && (
        <form className="dash-inline-form" onSubmit={handleCreate}>
          {formError && <div className="form-error">{formError}</div>}
          <div className="dash-form-grid">
            <label>
              <span>Query summary</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Timetable conflict for Grade 11B"
              />
            </label>
            <label>
              <span>Submitted by</span>
              <input
                type="text"
                value={submittedBy}
                onChange={(e) => setSubmittedBy(e.target.value)}
                placeholder="e.g. Registrar Office / Student"
              />
            </label>
            <label>
              <span>Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as QueryCategory)}
              >
                <option value="Academic">Academic</option>
                <option value="Admissions">Admissions</option>
                <option value="Faculty">Faculty</option>
                <option value="Platform Support">Platform Support</option>
              </select>
            </label>
            <label>
              <span>Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as QueryPriority)}
              >
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>
          <label className="dash-full-field">
            <span>Details / resolution notes</span>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional context for academic coordinator or Super Admin..."
            />
          </label>
          <div className="dash-form-actions">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={busy}
            >
              {busy ? 'Saving...' : 'Submit query'}
            </button>
          </div>
        </form>
      )}

      <div className="dash-stack">
        {filtered.length === 0 ? (
          <div className="dash-panel">
            <p className="dash-empty">No queries in this status.</p>
          </div>
        ) : (
          filtered.map((query) => (
            <article key={query.id} className="dash-query-card">
              <div className="dash-query-main">
                <div className="row-title">
                  <code>{query.query_code}</code>
                  <span className="tier-badge">{query.category}</span>
                  {query.priority === 'high' && (
                    <span className="status-pill status-pill-amber">
                      High priority
                    </span>
                  )}
                </div>
                <h3>{query.title}</h3>
                <p className="table-sub">Submitted by {query.submitted_by}</p>
                {query.notes && <p className="dash-query-notes">{query.notes}</p>}
              </div>

              <div className="dash-query-actions">
                <label>
                  <span>Status</span>
                  <select
                    value={query.status}
                    disabled={busy}
                    onChange={(e) =>
                      void onUpdateStatus(
                        query.id,
                        e.target.value as QueryStatus,
                      )
                    }
                  >
                    <option value="open">Open</option>
                    <option value="in_review">In Review</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </label>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  )
}
