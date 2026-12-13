import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import { MotionConfig } from 'motion/react'
import { AuthProvider, useAuth } from './lib/auth'
import { I18nProvider, useI18n } from './lib/i18n'
import { supabaseConfigured } from './lib/supabase'
import { ToastProvider } from './components/toast'
import { AppShell } from './components/AppShell'
import { Button, Spinner } from './components/ui'
const Landing = lazy(() => import('./pages/Landing'))
const AuthPage = lazy(() => import('./pages/Auth'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const Onboarding = lazy(() => import('./pages/Onboarding'))
import Explore from './pages/Explore'
const ActivityDetail = lazy(() => import('./pages/ActivityDetail'))
const ActivityForm = lazy(() => import('./pages/ActivityForm'))
const MyPlans = lazy(() => import('./pages/MyPlans'))
const Buddies = lazy(() => import('./pages/Buddies'))
const Chats = lazy(() => import('./pages/Chats'))
const ChatRoom = lazy(() => import('./pages/ChatRoom'))
const Notifications = lazy(() => import('./pages/Notifications'))
const Profile = lazy(() => import('./pages/Profile'))
const Moderation = lazy(() => import('./pages/Moderation'))

function RequireAuth({ children, onboarding = false }: { children: ReactNode; onboarding?: boolean }) {
  const { session, profile, loading, authError } = useAuth()
  const location = useLocation()
  if (loading) return <Spinner />
  if (!session) return <Navigate to="/auth" replace state={{ from: location.pathname }} />
  // A session without a loadable profile must end in an actionable state, never an endless spinner.
  if (authError || !profile) return <AccountLoadError message={authError} />
  if (!onboarding && !profile.onboarded) return <Navigate to="/onboarding" replace />
  return <>{children}</>
}

function AccountLoadError({ message }: { message: string | null }) {
  const { refresh, signOut } = useAuth()
  const { tx } = useI18n()
  return (
    <div role="alert" className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 px-6">
      <h1 className="text-3xl font-extrabold">{tx('We could not load your account', 'โหลดข้อมูลบัญชีของคุณไม่ได้')}</h1>
      <p className="text-ink-2">{message ?? tx('Your profile is missing.', 'ไม่พบโปรไฟล์ของคุณ')}</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => refresh()}>{tx('Try again', 'ลองอีกครั้ง')}</Button>
        <Button variant="secondary" onClick={() => signOut()}>{tx('Sign out', 'ออกจากระบบ')}</Button>
      </div>
    </div>
  )
}

function RequireModerator({ children }: { children: ReactNode }) {
  const { isModerator } = useAuth()
  return isModerator ? <>{children}</> : <Navigate to="/app" replace />
}

function MissingConfig() {
  return (
    <div className="mx-auto max-w-xl px-6 py-24">
      <h1 className="text-3xl font-extrabold">Supabase is not configured</h1>
      <p className="mt-3 text-ink-2">Create <code>.env.local</code> from <code>.env.example</code> with your project URL and anon key, then restart the dev server. See README.md.</p>
    </div>
  )
}

export default function App() {
  if (!supabaseConfigured) return <MissingConfig />
  return (
    <MotionConfig reducedMotion="user">
      <I18nProvider>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <Suspense fallback={<Spinner />}>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/auth/reset" element={<ResetPassword />} />
                <Route path="/onboarding" element={<RequireAuth onboarding><Onboarding /></RequireAuth>} />
                <Route path="/app" element={<RequireAuth><AppShell /></RequireAuth>}>
                  <Route index element={<Explore />} />
                  <Route path="activity/:id" element={<ActivityDetail />} />
                  <Route path="activity/:id/edit" element={<ActivityForm />} />
                  <Route path="create" element={<ActivityForm />} />
                  <Route path="plans" element={<MyPlans />} />
                  <Route path="buddies" element={<Buddies />} />
                  <Route path="chats" element={<Chats />} />
                  <Route path="chats/:groupId" element={<ChatRoom />} />
                  <Route path="notifications" element={<Notifications />} />
                  <Route path="profile" element={<Profile />} />
                  <Route path="moderation" element={<RequireModerator><Moderation /></RequireModerator>} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </Suspense>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </I18nProvider>
    </MotionConfig>
  )
}
