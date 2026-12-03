import { Suspense, lazy, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { ThemeProvider } from './lib/theme';
import AppShell from './components/AppShell';
import { Spinner } from './components/ui';

/* Public + auth pages load eagerly: they are the first paint. */
import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';

/* Everything behind auth is split so the landing page stays fast. */
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Onboarding = lazy(() => import('./pages/Onboarding'));
const Tutor = lazy(() => import('./pages/Tutor'));
const Speaking = lazy(() => import('./pages/Speaking'));
const Lessons = lazy(() => import('./pages/Lessons'));
const LessonDetail = lazy(() => import('./pages/LessonDetail'));
const Grammar = lazy(() => import('./pages/Grammar'));
const Vocabulary = lazy(() => import('./pages/Vocabulary'));
const Pronunciation = lazy(() => import('./pages/Pronunciation'));
const Translation = lazy(() => import('./pages/Translation'));
const Listening = lazy(() => import('./pages/Listening'));
const Reading = lazy(() => import('./pages/Reading'));
const Writing = lazy(() => import('./pages/Writing'));
const Progress = lazy(() => import('./pages/Progress'));
const Profile = lazy(() => import('./pages/Profile'));
const Settings = lazy(() => import('./pages/Settings'));
const Pricing = lazy(() => import('./pages/Pricing'));
const Admin = lazy(() => import('./pages/Admin'));

function FullPageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-app">
      <div className="flex flex-col items-center gap-3">
        <Spinner className="h-8 w-8" />
        <p className="text-sm text-muted">Loading Nova…</p>
      </div>
    </div>
  );
}

function Protected({ children, adminOnly }: { children: ReactNode; adminOnly?: boolean }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  if (adminOnly && user.role !== 'admin') return <Navigate to="/home" replace />;

  const needsOnboarding = !user.profile?.onboarding_complete && location.pathname !== '/onboarding';
  if (needsOnboarding) return <Navigate to="/onboarding" replace />;

  return <AppShell>{children}</AppShell>;
}

function PublicOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <FullPageSpinner />;
  if (user) return <Navigate to={user.profile?.onboarding_complete ? '/home' : '/onboarding'} replace />;
  return <>{children}</>;
}

function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="font-display text-5xl font-bold text-brand-500">404</p>
      <h1 className="mt-3 font-display text-2xl font-bold">This page took a different lesson</h1>
      <p className="mt-2 text-sm text-muted">The page you were looking for is not here.</p>
      <a href="/home" className="mt-6 inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white">
        Back to home
      </a>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<FullPageSpinner />}>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
              <Route path="/signup" element={<PublicOnly><Signup /></PublicOnly>} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ForgotPassword />} />

              <Route path="/onboarding" element={<Protected><Onboarding /></Protected>} />
              <Route path="/home" element={<Protected><Dashboard /></Protected>} />
              <Route path="/tutor" element={<Protected><Tutor /></Protected>} />
              <Route path="/speaking" element={<Protected><Speaking /></Protected>} />
              <Route path="/lessons" element={<Protected><Lessons /></Protected>} />
              <Route path="/lessons/:slug" element={<Protected><LessonDetail /></Protected>} />
              <Route path="/grammar" element={<Protected><Grammar /></Protected>} />
              <Route path="/vocabulary" element={<Protected><Vocabulary /></Protected>} />
              <Route path="/pronunciation" element={<Protected><Pronunciation /></Protected>} />
              <Route path="/translation" element={<Protected><Translation /></Protected>} />
              <Route path="/listening" element={<Protected><Listening /></Protected>} />
              <Route path="/reading" element={<Protected><Reading /></Protected>} />
              <Route path="/writing" element={<Protected><Writing /></Protected>} />
              <Route path="/progress" element={<Protected><Progress /></Protected>} />
              <Route path="/profile" element={<Protected><Profile /></Protected>} />
              <Route path="/settings" element={<Protected><Settings /></Protected>} />
              <Route path="/pricing" element={<Protected><Pricing /></Protected>} />
              <Route path="/admin" element={<Protected adminOnly><Admin /></Protected>} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
