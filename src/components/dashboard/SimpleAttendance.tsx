import type { AttendanceSummary } from '../../types/dashboard.ts'
import { TRANSLATIONS, type AppLanguage } from '../../utils/i18n.ts'

interface SimpleAttendanceProps {
  attendance: AttendanceSummary[]
  busy?: boolean
  language: AppLanguage
}

export function SimpleAttendance({ attendance, language }: SimpleAttendanceProps) {
  const t = TRANSLATIONS[language]
  const latest = attendance[0] || { total_present: 0, total_absent: 0, total_leave: 0 }
  const total = latest.total_present + latest.total_absent + latest.total_leave
  const presentPct = total > 0 ? Math.round((latest.total_present / total) * 100) : 0

  return (
    <div className="dash-stack">
      <div className="dash-panel">
        <div className="dash-panel-head">
          <h3>{t.daily_attendance_summary}</h3>
          <span className="mono-tag">{latest.date || t.today}</span>
        </div>

        <div className="dash-kpi-grid">
          <div className="dash-kpi-card">
            <span className="dash-kpi-label">{t.present}</span>
            <strong className="dash-kpi-value text-green">{latest.total_present}</strong>
            <div className="progress-bar-bg">
              <div className="progress-bar-fill bg-green" style={{ width: `${presentPct}%` }}></div>
            </div>
          </div>
          <div className="dash-kpi-card">
            <span className="dash-kpi-label">{t.absent}</span>
            <strong className="dash-kpi-value text-red">{latest.total_absent}</strong>
          </div>
          <div className="dash-kpi-card">
            <span className="dash-kpi-label">{t.on_leave_tag}</span>
            <strong className="dash-kpi-value text-amber">{latest.total_leave}</strong>
          </div>
        </div>
      </div>

      <div className="dash-panel">
        <div className="dash-panel-head">
          <h3>{t.recent_history}</h3>
        </div>
        <div className="dash-table-wrapper">
          <table className="dash-table">
            <thead>
              <tr>
                <th>{t.date}</th>
                <th>{t.present}</th>
                <th>{t.absent}</th>
                <th>{t.on_leave_tag}</th>
                <th>{t.rate}</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((row) => {
                const rowTotal = row.total_present + row.total_absent + row.total_leave
                const rate = rowTotal > 0 ? Math.round((row.total_present / rowTotal) * 100) : 0
                return (
                  <tr key={row.date}>
                    <td><strong>{row.date}</strong></td>
                    <td className="text-green">{row.total_present}</td>
                    <td className="text-red">{row.total_absent}</td>
                    <td>{row.total_leave}</td>
                    <td>
                      <span className={`status-pill ${rate > 90 ? 'status-pill-green' : 'status-pill-amber'}`}>
                        {rate}%
                      </span>
                    </td>
                  </tr>
                )
              })}
              {attendance.length === 0 && (
                <tr>
                  <td colSpan={5} className="dash-empty-cell">{t.no_attendance_logs}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
