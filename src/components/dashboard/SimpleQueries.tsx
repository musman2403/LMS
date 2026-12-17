import { useState, type FormEvent } from 'react'
import type {
  CampusQueryRecord,
  QueryCategory,
  QueryPriority,
  QueryStatus,
} from '../../types/dashboard.ts'
import { DashModal } from './DashModal.tsx'
import { TRANSLATIONS, type AppLanguage } from '../../utils/i18n.ts'

interface SimpleQueriesProps {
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
  language: AppLanguage
}

export function SimpleQueries({
  queries,
  busy,
  onAddQuery,
  onUpdateStatus,
  language,
}: SimpleQueriesProps) {
  const t = TRANSLATIONS[language]
  const [statusFilter, setStatusFilter] = useState<'all' | QueryStatus>('all')
  const [addOpen, setAddOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [submittedBy, setSubmittedBy] = useState('')
  const [category, setCategory] = useState<QueryCategory>('Academic')
  const [priority, setPriority] = useState<QueryPriority>('normal')
  const [notes, setNotes] = useState('')
  const [formErr, setFormErr] = useState<string | null>(null)

  const filtered = queries.filter(
    (q) => statusFilter === 'all' || q.status === statusFilter,
  )

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim() || !submittedBy.trim()) {
      setFormErr(t.queries_form_error)
      return
    }
    setFormErr(null)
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
    setAddOpen(false)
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
                ? t.queries_filter_all
                : status === 'in_review'
                ? t.queries_filter_in_review
                : status === 'resolved'
                ? t.queries_filter_resolved
                : t.queries_filter_open}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={() => setAddOpen(true)}
        >
          {t.queries_new}
        </button>
      </div>

      <div className="dash-stack">
        {filtered.length === 0 ? (
          <div className="dash-panel">
            <p className="dash-empty">{t.queries_none}</p>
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
                      {t.queries_high_priority}
                    </span>
                  )}
                </div>
                <h3>{query.title}</h3>
                <p className="table-sub">{t.queries_from.replace('{0}', query.submitted_by)}</p>
                {query.notes && <p className="dash-query-notes">{query.notes}</p>}
              </div>

              <div className="dash-query-actions">
                <label>
                  <span>{t.queries_status}</span>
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
                    <option value="open">{t.queries_filter_open}</option>
                    <option value="in_review">{t.queries_filter_in_review}</option>
                    <option value="resolved">{t.queries_filter_resolved}</option>
                  </select>
                </label>
              </div>
            </article>
          ))
        )}
      </div>

      <DashModal
        open={addOpen}
        title={t.queries_modal_title}
        subtitle={t.queries_modal_subtitle}
        onClose={() => setAddOpen(false)}
      >
        <form
          className="dash-modal-form"
          onSubmit={(e) => void handleCreate(e)}
        >
          {formErr && <div className="form-error">{formErr}</div>}
          <label>
            <span>{t.queries_subject}</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.queries_subject_placeholder}
            />
          </label>
          <div className="dash-form-grid">
            <label>
              <span>{t.queries_submitted_by}</span>
              <input
                type="text"
                value={submittedBy}
                onChange={(e) => setSubmittedBy(e.target.value)}
                placeholder={t.queries_submitted_by_placeholder}
              />
            </label>
            <label>
              <span>{t.queries_category}</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as QueryCategory)}
              >
                <option value="Academic">{t.queries_category_academic}</option>
                <option value="Admissions">{t.queries_category_admissions}</option>
                <option value="Faculty">{t.queries_category_faculty}</option>
                <option value="Platform Support">{t.queries_category_platform}</option>
              </select>
            </label>
          </div>
          <label>
            <span>{t.queries_priority}</span>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as QueryPriority)}
            >
              <option value="normal">{t.queries_priority_normal}</option>
              <option value="high">{t.queries_priority_high}</option>
            </select>
          </label>
          <label>
            <span>{t.queries_notes}</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setAddOpen(false)}
            >
              {t.cancel}
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {t.queries_save}
            </button>
          </div>
        </form>
      </DashModal>
    </div>
  )
}