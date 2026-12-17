import { TENANT_CURRENCIES, type TenantCurrencyConfig } from '../../utils/money.ts'
import { LANGUAGES, TRANSLATIONS, type AppLanguage } from '../../utils/i18n.ts'

interface SettingsPanelProps {
  instituteName: string
  slug: string
  planTier: string
  userEmail: string | null
  currencyCode: TenantCurrencyConfig['code']
  onChangeCurrency: (code: TenantCurrencyConfig['code']) => void
  canSeedLive: boolean
  busy: boolean
  onSeedLiveStarter: () => Promise<void>
  language: AppLanguage
  onLanguageChange: (lang: AppLanguage) => void
}

export function SettingsPanel({
  instituteName,
  slug,
  planTier,
  userEmail,
  currencyCode,
  onChangeCurrency,
  canSeedLive,
  busy,
  onSeedLiveStarter,
  language,
  onLanguageChange,
}: SettingsPanelProps) {
  const t = TRANSLATIONS[language]

  return (
    <div className="dash-two-col">
      <section className="dash-panel">
        <span className="console-kicker">{t.institute_profile}</span>
        <h3>{t.workspace_details}</h3>
        <dl className="auth-meta-list dash-settings-list">
          <div>
            <dt>{t.students}</dt>
            <dd>{instituteName}</dd>
          </div>
          <div>
            <dt>{t.portal_address}</dt>
            <dd>{slug}.academe.edu</dd>
          </div>
          <div>
            <dt>{t.plan}</dt>
            <dd>{planTier}</dd>
          </div>
          <div>
            <dt>{t.signed_in_as}</dt>
            <dd>{userEmail ?? t.not_signed_in}</dd>
          </div>
        </dl>
      </section>

      <section className="dash-panel">
        <span className="console-kicker">{t.preferences}</span>
        <h3>{t.billing_setup}</h3>
        <dl className="auth-meta-list dash-settings-list">
          <div>
            <dt>{t.fee_currency}</dt>
            <dd style={{ marginTop: 6 }}>
              <select
                aria-label={t.fee_currency}
                value={currencyCode}
                onChange={(e) =>
                  onChangeCurrency(
                    e.target.value as TenantCurrencyConfig['code'],
                  )
                }
                style={{
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--bg)',
                  width: '100%',
                }}
              >
                {Object.values(TENANT_CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol.trim()})
                  </option>
                ))}
              </select>
            </dd>
          </div>
          <div>
            <dt>{t.language}</dt>
            <dd style={{ marginTop: 6 }}>
              <select
                aria-label={t.language}
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as AppLanguage)}
                style={{
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--bg)',
                  width: '100%',
                }}
              >
                {Object.entries(LANGUAGES).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </dd>
          </div>
          {canSeedLive && (
            <div>
              <dt>{t.starter_data}</dt>
              <dd style={{ marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={busy}
                  onClick={() => void onSeedLiveStarter()}
                >
                  {busy ? t.populating : t.add_sample_data}
                </button>
              </dd>
            </div>
          )}
        </dl>
      </section>
    </div>
  )
}
