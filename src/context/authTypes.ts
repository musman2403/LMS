import { createContext, useContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'

export type LmsRole =
  | 'super_admin'
  | 'institution_admin'
  | 'teacher'
  | 'student'

export interface TenantInfo {
  id: string
  name: string
  slug: string
  plan_tier: string
  status: string
  currency_code?: string
}

export interface UserProfile {
  id: string
  tenant_id: string | null
  full_name: string
  email: string
  role: LmsRole
  tenant?: TenantInfo | null
}

export interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: UserProfile | null
  isTestSession: boolean
  isAuthenticated: boolean
  loading: boolean
  refreshProfile: () => Promise<void>
  signInAsTestUser: () => void
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return ctx
}
