import type { UserProfile } from '../context/authTypes.ts'

export const TEST_INSTITUTE_CREDENTIALS = {
  workspaceSlug: 'northbridge',
  workspaceName: 'Northbridge Academy',
  roleLabel: 'Institution Admin' as const,
  email: 'test.admin@northbridge.edu',
  password: 'TestPass123!',
}

export const TEST_INSTITUTE_PROFILE: UserProfile = {
  id: 'test-user-admin-001',
  tenant_id: 'test-tenant-northbridge',
  full_name: 'Ayesha Siddiqui (Test User)',
  email: TEST_INSTITUTE_CREDENTIALS.email,
  role: 'institution_admin',
  tenant: {
    id: 'test-tenant-northbridge',
    name: TEST_INSTITUTE_CREDENTIALS.workspaceName,
    slug: TEST_INSTITUTE_CREDENTIALS.workspaceSlug,
    plan_tier: 'Multi-Campus Network',
    status: 'active',
    currency_code: 'PKR',
  },
}
