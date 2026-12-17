import { useState } from 'react'
import type { AnnouncementRecord } from '../../types/dashboard.ts'
import { TRANSLATIONS, type AppLanguage } from '../../utils/i18n.ts'

interface SimpleAnnouncementsProps {
  announcements: AnnouncementRecord[]
  busy?: boolean
  onAddAnnouncement?: (a: Omit<AnnouncementRecord, 'id' | 'created_at'>) => void
  language: AppLanguage
}

export function SimpleAnnouncements({
  announcements,
  busy,
  onAddAnnouncement,
  language,
}: SimpleAnnouncementsProps) {
  const t = TRANSLATIONS[language]
  const [showAdd, setShowAdd] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [audience, setAudience] = useState<AnnouncementRecord['audience']>('all')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return
    onAddAnnouncement?.({
      title: title.trim(),
      content: content.trim(),
      audience,
      created_by: 'Administrator',
    })
    setTitle('')
    setContent('')
    setShowAdd(false)
  }

  return (
    <div className="dash-stack">
      <div className="dash-action-bar">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowAdd(!showAdd)}
          disabled={busy}
        >
          {showAdd ? t.cancel : t.announcements_new}
        </button>
      </div>

      {showAdd && (
        <section className="dash-panel">
          <div className="dash-panel-head">
            <h3>{t.announcements_post_new}</h3>
          </div>
          <form className="auth-form" onSubmit={handleSubmit}>
            <label>
              <span>{t.announcements_title}</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.announcements_title_placeholder}
                required
              />
            </label>
            <label>
              <span>{t.announcements_audience}</span>
              <select
                value={audience}
                onChange={(e) =>
                  setAudience(e.target.value as AnnouncementRecord['audience'])
                }
              >
                <option value="all">{t.announcements_all}</option>
                <option value="students">{t.announcements_students_only}</option>
                <option value="teachers">{t.announcements_teachers_only}</option>
                <option value="staff">{t.announcements_staff_only}</option>
              </select>
            </label>
            <label>
              <span>{t.announcements_content}</span>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={t.announcements_content_placeholder}
                rows={4}
                required
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {t.announcements_post}
            </button>
          </form>
        </section>
      )}

      <div className="dash-grid-list">
        {announcements.map((ann) => (
          <article key={ann.id} className="dash-panel announcement-card">
            <div className="dash-panel-head">
              <div className="ann-meta">
                <span className="mono-tag">{ann.audience.toUpperCase()}</span>
                <span className="date-tag">
                  {new Date(ann.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
            <h4>{ann.title}</h4>
            <p>{ann.content}</p>
            <div className="ann-footer">
              <span className="by-tag">{t.announcements_posted_by.replace('{0}', ann.created_by)}</span>
            </div>
          </article>
        ))}
        {announcements.length === 0 && (
          <p className="dash-empty">{t.announcements_none}</p>
        )}
      </div>
    </div>
  )
}
