import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase.ts'
import {
  AuthContext,
  type TenantInfo,
  type UserProfile,
} from './authTypes.ts'

async function fetchProfileForUser(
  userId: string,
): Promise<UserProfile | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, tenant_id, full_name, email, role, tenant:tenants(id, name, slug, plan_tier, status)',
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
  const [loading, setLoading] = useState<boolean>(Boolean(supabase))

  const loadSessionAndProfile = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession)
    if (!nextSession?.user) {
      setProfile(null)
      setLoading(false)
      return
    }
    const loadedProfile = await fetchProfileForUser(nextSession.user.id)
    setProfile(loadedProfile)
    setLoading(false)
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return
    const loadedProfile = await fetchProfileForUser(session.user.id)
    setProfile(loadedProfile)
  }, [session])

  const signOut = useCallback(async () => {
    if (!supabase) return
    await supabase.auth.signOut()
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

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
