interface SettingsPanelProps {
  instituteName: string
  slug: string
  planTier: string
  tenantId: string
  isDemoMode: boolean
  userEmail: string | null
  userRole: string | null
}

export function SettingsPanel({
  instituteName,
  slug,
  planTier,
  tenantId,
  isDemoMode,
  userEmail,
  userRole,
}: SettingsPanelProps) {
  return (
    <div className="dash-two-col">
      <section className="dash-panel">
        <span className="console-kicker">INSTITUTION PROFILE</span>
        <h3>Tenant Workspace Identity</h3>
        <dl className="auth-meta-list dash-settings-list">
          <div>
            <dt>Education System Name</dt>
            <dd>{instituteName}</dd>
          </div>
          <div>
            <dt>Workspace Subdomain</dt>
            <dd>{slug}.academe.edu</dd>
          </div>
          <div>
            <dt>Subscription Tier</dt>
            <dd>{planTier}</dd>
          </div>
          <div>
            <dt>Tenant ID</dt>
            <dd>
              <code>{tenantId}</code>
            </dd>
          </div>
        </dl>
      </section>

      <section className="dash-panel">
        <span className="console-kicker">AUTHENTICATION &amp; STORAGE</span>
        <h3>Connection Status</h3>
        <dl className="auth-meta-list dash-settings-list">
          <div>
            <dt>Data Mode</dt>
            <dd>
              {isDemoMode
                ? 'Interactive Preview Mode (local browser state)'
                : 'Live Supabase Postgres + Row-Level Security'}
            </dd>
          </div>
          <div>
            <dt>Signed-in Operator</dt>
            <dd>{userEmail ?? 'Demo visitor (not signed in)'}</dd>
          </div>
          <div>
            <dt>Assigned Role</dt>
            <dd>{userRole ?? 'institution_admin (preview)'}</dd>
          </div>
        </dl>
      </section>
    </div>
  )
}
