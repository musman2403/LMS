import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { TEST_INSTITUTE_PROFILE } from '../data/testCredentials.ts'
import { supabase } from '../lib/supabase.ts'
import {
  AuthContext,
  type TenantInfo,
  type UserProfile,
} from './authTypes.ts'

const TEST_SESSION_STORAGE_KEY = 'academe_test_session'

async function fetchProfileForUser(
  userId: string,
): Promise<UserProfile | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, tenant_id, full_name, email, role, tenant:tenants(id, name, slug, plan_tier, status, currency_code)',
    )
    .eq('id', userId)
    .maybeSingle()

  if (error || !data) {
    return null
  }

  const rawTenant = Array.isArray(data.tenant)
    ? (data.tenant[0] ?? null)
    : (data.tenant ?? null)

  return {
    id: data.id,
    tenant_id: data.tenant_id,
    full_name: data.full_name,
    email: data.email,
    role: data.role as UserProfile['role'],
    tenant: rawTenant as TenantInfo | null,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isTestSession, setIsTestSession] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return window.sessionStorage.getItem(TEST_SESSION_STORAGE_KEY) === '1'
  })
  const [loading, setLoading] = useState<boolean>(Boolean(supabase))

  const loadSessionAndProfile = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession)
    if (!nextSession?.user) {
      setProfile(null)
      setLoading(false)
      return
    }
    window.sessionStorage.removeItem(TEST_SESSION_STORAGE_KEY)
    setIsTestSession(false)
    const loadedProfile = await fetchProfileForUser(nextSession.user.id)
    setProfile(loadedProfile)
    setLoading(false)
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return
    const loadedProfile = await fetchProfileForUser(session.user.id)
    setProfile(loadedProfile)
  }, [session])

  const signInAsTestUser = useCallback(() => {
    window.sessionStorage.setItem(TEST_SESSION_STORAGE_KEY, '1')
    setIsTestSession(true)
  }, [])

  const signOut = useCallback(async () => {
    window.sessionStorage.removeItem(TEST_SESSION_STORAGE_KEY)
    setIsTestSession(false)
    if (supabase) {
      await supabase.auth.signOut()
    }
    setSession(null)
    setProfile(null)
  }, [])

  useEffect(() => {
    if (!supabase) return

    let active = true

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      void loadSessionAndProfile(data.session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      void loadSessionAndProfile(nextSession)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [loadSessionAndProfile])

  const effectiveProfile = session?.user
    ? profile
    : isTestSession
      ? TEST_INSTITUTE_PROFILE
      : null

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile: effectiveProfile,
        isTestSession: !session?.user && isTestSession,
        isAuthenticated: Boolean(session?.user || isTestSession),
        loading,
        refreshProfile,
        signInAsTestUser,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
