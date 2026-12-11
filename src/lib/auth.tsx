import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { errorMessage, supabase } from './supabase'
import type { ComfortPrefs, Profile } from './domain'

type AuthState = {
  session: Session | null
  profile: Profile | null
  prefs: ComfortPrefs | null
  isModerator: boolean
  loading: boolean
  /** Set when the signed-in user's data could not be loaded. Never left as an endless spinner. */
  authError: string | null
  refresh: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)
export const SESSION_ENDED_KEY = 'kbyou.sessionEnded'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [prefs, setPrefs] = useState<ComfortPrefs | null>(null)
  const [isModerator, setIsModerator] = useState(false)
  const [loading, setLoading] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)

  const load = useCallback(async (s: Session | null) => {
    setAuthError(null)
    if (!s) {
      setProfile(null); setPrefs(null); setIsModerator(false); setLoading(false)
      return
    }
    const uid = s.user.id
    try {
      const [p, c, r] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
        supabase.from('comfort_prefs').select('*').eq('user_id', uid).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id', uid),
      ])
      const failed = p.error ?? c.error ?? r.error
      if (failed) throw failed
      if (!p.data || !c.data) {
        // The session token is valid but this account has no data here. Ask the auth server whether
        // the user still exists (e.g. the database was reset, or the account was deleted).
        const { error: userErr } = await supabase.auth.getUser()
        if (userErr) {
          sessionStorage.setItem(SESSION_ENDED_KEY, '1')
          await supabase.auth.signOut({ scope: 'local' })
          return
        }
        throw new Error('Your profile could not be found. Try again, or sign out and back in.')
      }
      setProfile(p.data)
      setPrefs(c.data)
      setIsModerator((r.data ?? []).some((x) => x.role === 'moderator' || x.role === 'admin'))
    } catch (e) {
      setProfile(null); setPrefs(null)
      setAuthError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      load(data.session)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        setLoading(true)
        // Defer: calling Supabase inside this callback can deadlock the auth lock.
        setTimeout(() => load(s), 0)
      }
    })
    return () => sub.subscription.unsubscribe()
  }, [load])

  const value: AuthState = {
    session, profile, prefs, isModerator, loading, authError,
    refresh: () => load(session),
    signOut: async () => { await supabase.auth.signOut() },
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth outside provider')
  return ctx
}
