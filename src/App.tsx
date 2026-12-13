import React, { Component, ErrorInfo, ReactNode, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LegalModal } from './components/LegalModal';
import { PublicRoute } from './components/PublicNavbar';
import { LandingPage } from './pages/LandingPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AuthPage } from './pages/AuthPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { MentorDashboard } from './pages/mentor/MentorDashboard';
import { AdminDashboard } from './pages/admin/AdminDashboard';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unexpected rendering error.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('SANKETRA ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm max-w-md w-full p-8 text-center space-y-4">
            <h1 className="font-heading text-xl font-bold text-[#204F78]">
              Unable to render this view
            </h1>
            <p className="text-xs text-slate-600 break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#159A91] text-white text-sm font-semibold"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const AppRouter: React.FC = () => {
  const { user, profile, loading, profileLoading, profileError, recoveryMode, refreshProfile, signOut } =
    useAuth();
  const [route, setRoute] = useState<PublicRoute>('home');
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  useEffect(() => {
    if (!user || !profile) return;
    if (route === 'home' && window.location.hash.includes('access_token')) {
      window.history.pushState({ route: 'dashboard' }, '');
      setRoute('dashboard');
    }
  }, [user, profile, route]);

  useEffect(() => {
    if (!window.history.state?.route) {
      window.history.replaceState({ route: 'home' }, '');
    }
    const onPopState = (e: PopStateEvent) => {
      const next = (e.state?.route as PublicRoute) || 'home';
      setRoute(next);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = (nextRoute: PublicRoute, sectionId?: string) => {
    if (nextRoute !== route) {
      window.history.pushState({ route: nextRoute }, '');
    }
    setRoute(nextRoute);
    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 260);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (recoveryMode) {
    return <ResetPasswordPage onDone={() => handleNavigate('dashboard')} />;
  }

  if (route === 'dashboard' && user) {
    // Wait cleanly with role-specific status ('Logging in...' / 'Signing in...') until profile loads
    const metaRole = (user.user_metadata?.requested_role as string | undefined) || '';
    if (!profile) {
      if (loading || profileLoading) {
        return (
          <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm px-6 py-4 flex items-center gap-3 text-sm text-[#204F78] font-semibold">
              <span className="w-4 h-4 rounded-full border-2 border-[#159A91] border-t-transparent animate-spin" />
              {metaRole === 'mentor' ? 'Signing in...' : 'Logging in...'}
            </div>
          </div>
        );
      }
      return (
        <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm max-w-lg w-full p-7 space-y-4">
            <h1 className="font-heading text-xl font-bold text-[#204F78]">
              Account Setup Needed in Supabase
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {profileError ||
                'Your Supabase session is active, but your profile record is missing. Ensure migrations have been executed in Supabase SQL Editor.'}
            </p>
            <div className="p-3 rounded-xl bg-[#F7F9FC] border border-slate-200 text-xs text-slate-600">
              Signed in as: <strong>{user.email}</strong>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={() => void refreshProfile()}
                className="px-4 py-2.5 rounded-xl bg-[#159A91] text-white text-xs font-semibold"
              >
                Retry Loading Dashboard
              </button>
              <button
                onClick={() => handleNavigate('home')}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#204F78]"
              >
                Back to Home
              </button>
              <button
                onClick={() => void signOut()}
                className="px-4 py-2.5 rounded-xl bg-[#204F78] text-white text-xs font-semibold"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (profile.role === 'admin') {
      return <AdminDashboard onGoHome={() => handleNavigate('home')} />;
    }
    if (profile.role === 'mentor') {
      return <MentorDashboard onGoHome={() => handleNavigate('home')} />;
    }
    return <StudentDashboard onGoHome={() => handleNavigate('home')} />;
  }

  const effectivePublicRoute = route === 'dashboard' && !user ? 'home' : route;

  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div
          key={effectivePublicRoute}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.14, ease: 'easeOut' }}
        >
          {effectivePublicRoute === 'home' && (
            <LandingPage onNavigate={handleNavigate} onOpenLegal={(t) => setLegalModal(t)} />
          )}
          {effectivePublicRoute === 'about' && (
            <AboutPage onNavigate={handleNavigate} onOpenLegal={(t) => setLegalModal(t)} />
          )}
          {effectivePublicRoute === 'contact' && (
            <ContactPage onNavigate={handleNavigate} onOpenLegal={(t) => setLegalModal(t)} />
          )}
          {(effectivePublicRoute === 'auth-student' || effectivePublicRoute === 'register') && (
            <AuthPage
              roleMode="student"
              initialTab={effectivePublicRoute === 'register' ? 'register' : 'login'}
              onNavigate={handleNavigate}
              onAuthSuccess={() => handleNavigate('dashboard')}
            />
          )}
          {effectivePublicRoute === 'auth-mentor' && (
            <AuthPage
              roleMode="mentor"
              onNavigate={handleNavigate}
              onAuthSuccess={() => handleNavigate('dashboard')}
            />
          )}
          {effectivePublicRoute === 'forgot-password' && (
            <ForgotPasswordPage onNavigate={handleNavigate} />
          )}
        </motion.div>
      </AnimatePresence>
      <LegalModal openTab={legalModal} onClose={() => setLegalModal(null)} />
    </>
  );
};

export function App() {
  return (
    <AppErrorBoundary>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </AppErrorBoundary>
  );
}

export default App;
