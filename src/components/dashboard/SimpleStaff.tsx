import type {
  AppUserRecord,
  RolePermissionEntry,
  UserAccountStatus,
} from '../../types/users.ts'
import { TRANSLATIONS, type AppLanguage } from '../../utils/i18n.ts'

interface SimpleStaffProps {
  users: AppUserRecord[]
  permissions: RolePermissionEntry[]
  onUpdateUserStatus: (id: string, status: UserAccountStatus) => void
  onTogglePermission: (
    roleKey: string,
    field: keyof Omit<RolePermissionEntry, 'roleKey' | 'roleLabel'>,
  ) => void
  language: AppLanguage
}

export function SimpleStaff({
  users,
  permissions,
  onUpdateUserStatus,
  onTogglePermission,
  language,
}: SimpleStaffProps) {
  const t = TRANSLATIONS[language]
  const staffUsers = users.filter(
    (u) => u.role === 'staff' || u.role === 'institution_admin',
  )

  return (
    <div className="dash-stack">
      <section className="dash-panel">
        <div className="dash-panel-head">
          <h3>{t.staff_admin_staff_accounts}</h3>
        </div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>{t.staff_name}</th>
                <th>{t.staff_email_phone}</th>
                <th>{t.staff_role}</th>
                <th>{t.staff_2fa}</th>
                <th>{t.staff_status}</th>
              </tr>
            </thead>
            <tbody>
              {staffUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="dash-empty-cell">
                    {t.staff_no_staff}
                  </td>
                </tr>
              ) : (
                staffUsers.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.fullName}</strong>
                    </td>
                    <td>
                      <span>{u.email}</span>
                      {u.phone && <span className="table-sub">{u.phone}</span>}
                    </td>
                    <td>
                      <span className="tier-badge">
                        {u.staffSubRole ?? t.staff_role}
                      </span>
                    </td>
                    <td>{u.twoFactorEnabled ? t.staff_active : 'Off'}</td>
                    <td>
                      <select
                        aria-label={`Status for ${u.fullName}`}
                        value={u.status}
                        onChange={(e) =>
                          onUpdateUserStatus(
                            u.id,
                            e.target.value as UserAccountStatus,
                          )
                        }
                      >
                        <option value="active">{t.staff_active}</option>
                        <option value="invited">{t.staff_invited}</option>
                        <option value="suspended">{t.staff_suspended}</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="dash-panel">
        <div className="dash-panel-head">
          <div>
            <h3>{t.staff_role_permissions}</h3>
            <p className="table-sub">{t.staff_permissions_desc}</p>
          </div>
        </div>

        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>{t.staff_role_col}</th>
                <th>{t.staff_view_directory}</th>
                <th>{t.staff_edit_profiles}</th>
                <th>{t.staff_issue_fees}</th>
                <th>{t.staff_approve_waivers}</th>
                <th>{t.staff_edit_classes}</th>
              </tr>
            </thead>
            <tbody>
              {permissions.map((perm) => (
                <tr key={perm.roleKey}>
                  <td>
                    <strong>{perm.roleLabel}</strong>
                  </td>
                  {(
                    [
                      'usersView',
                      'usersEdit',
                      'feesIssue',
                      'feesApproveWaiver',
                      'academicsEdit',
                    ] as const
                  ).map((field) => (
                    <td key={field}>
                      <input
                        type="checkbox"
                        aria-label={`${perm.roleLabel} ${field}`}
                        checked={perm[field]}
                        onChange={() => onTogglePermission(perm.roleKey, field)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
