import { useState } from 'react'
import { computeStudentBalanceMinor } from '../../services/ledgerService.ts'
import type { FeeModuleBundle } from '../../types/fees.ts'
import type { AppUserRecord, StudentProfileRecord } from '../../types/users.ts'
import { formatMinorMoney } from '../../utils/money.ts'
import { TRANSLATIONS, type AppLanguage } from '../../utils/i18n.ts'
import { DashModal } from './DashModal.tsx'

interface SimpleGuardiansProps {
  users: AppUserRecord[]
  students: StudentProfileRecord[]
  feeBundle: FeeModuleBundle
  language: AppLanguage
}

interface GuardianGroup {
  key: string
  name: string
  relation: string
  phone: string
  email: string
  cnic: string
  children: StudentProfileRecord[]
  totalBalanceMinor: number
}

export function SimpleGuardians({
  users,
  students,
  feeBundle,
  language,
}: SimpleGuardiansProps) {
  const t = TRANSLATIONS[language]
  const [search, setSearch] = useState('')
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  const userById = new Map(users.map((u) => [u.id, u]))

  const groupsMap = new Map<string, GuardianGroup>()
  for (const sp of students) {
    const key = `${sp.guardianName.toLowerCase()}|${sp.guardianPhone}`
    const bal = computeStudentBalanceMinor(feeBundle.ledgerEntries, sp.id)
    const existing = groupsMap.get(key)
    if (existing) {
      existing.children.push(sp)
      existing.totalBalanceMinor += bal
    } else {
      groupsMap.set(key, {
        key,
        name: sp.guardianName,
        relation: sp.guardianRelation,
        phone: sp.guardianPhone,
        email: sp.guardianEmail,
        cnic: sp.guardianCnic,
        children: [sp],
        totalBalanceMinor: bal,
      })
    }
  }

  const groups = Array.from(groupsMap.values()).filter((g) => {
    const q = search.trim().toLowerCase()
    return (
      !q ||
      g.name.toLowerCase().includes(q) ||
      g.phone.toLowerCase().includes(q) ||
      g.cnic.toLowerCase().includes(q)
    )
  })

  const activeGroup = groups.find((g) => g.key === selectedKey) ?? null

  return (
    <div className="dash-stack">
      <div className="dash-toolbar">
        <input
          type="search"
          className="dash-search"
          placeholder={t.search_guardians_placeholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              <th>{t.guardian}</th>
              <th>{t.phone_email}</th>
              <th>{t.cnic_id}</th>
              <th>{t.linked_children}</th>
              <th>{t.family_fee_balance}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {groups.length === 0 ? (
              <tr>
                <td colSpan={6} className="dash-empty-cell">
                  {t.no_guardians_match || 'No guardians match your search.'}
                </td>
              </tr>
            ) : (
              groups.map((g) => (
                <tr key={g.key}>
                  <td>
                    <strong>{g.name}</strong>
                    <span className="table-sub">{g.relation}</span>
                  </td>
                  <td>
                    <span>{g.phone}</span>
                    {g.email && <span className="table-sub">{g.email}</span>}
                  </td>
                  <td>{g.cnic || '—'}</td>
                  <td>
                    {g.children
                      .map((c) => userById.get(c.userId)?.fullName ?? c.admissionNo)
                      .join(', ')}
                  </td>
                  <td className="mono-num">
                    {formatMinorMoney(g.totalBalanceMinor, feeBundle.currencyCode)}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedKey(g.key)}
                    >
                      {t.portal_view}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <DashModal
        open={Boolean(activeGroup)}
        title={activeGroup ? `${activeGroup.name} · ${t.family_summary}` : t.guardian}
        subtitle={
          activeGroup
            ? `${activeGroup.relation} · ${activeGroup.phone}`
            : undefined
        }
        onClose={() => setSelectedKey(null)}
      >
        {activeGroup && (
          <div className="dash-stack">
            {activeGroup.children.map((child) => {
              const stuName =
                userById.get(child.userId)?.fullName ?? child.admissionNo
              const bal = computeStudentBalanceMinor(
                feeBundle.ledgerEntries,
                child.id,
              )
              const childInvoices = feeBundle.invoices.filter(
                (i) => i.studentProfileId === child.id,
              )
              return (
                <div key={child.id} className="dash-mini-row">
                  <div>
                    <strong>
                      {stuName} ({child.className}-{child.sectionName})
                    </strong>
                    <span>
                      {t.attendance_standing
                        .replace('{0}', child.attendancePct.toString())
                        .replace('{1}', child.averageGrade)
                        .replace('{2}', childInvoices.length.toString())}
                    </span>
                  </div>
                  <strong className="mono-num">
                    {formatMinorMoney(bal, feeBundle.currencyCode)}
                  </strong>
                </div>
              )
            })}
          </div>
        )}
      </DashModal>
    </div>
  )
}
