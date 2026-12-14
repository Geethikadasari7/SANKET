import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Compass,
  Eye,
  EyeOff,
  GraduationCap,
  HeartHandshake,
  KeyRound,
  Loader2,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { PublicNavbar, PublicRoute } from '../components/PublicNavbar';
import { SupabaseSetupBanner } from '../components/SupabaseSetupBanner';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthPageProps {
  roleMode: 'student' | 'mentor';
  initialTab?: AuthTab;
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
  onAuthSuccess: () => void;
}

type AuthTab = 'login' | 'register';

export const AuthPage: React.FC<AuthPageProps> = ({
  roleMode,
  initialTab = 'login',
  onNavigate,
  onAuthSuccess,
}) => {
  const [activeRole, setActiveRole] = useState<'student' | 'mentor'>(roleMode);
  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [showInvite, setShowInvite] = useState(false);

  useEffect(() => {
    setActiveRole(roleMode);
  }, [roleMode]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Registration state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [university, setUniversity] = useState('');
  const [department, setDepartment] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('Second Year');
  const [studentCode, setStudentCode] = useState('');
  const [designation, setDesignation] = useState('Faculty Mentor');
  const [institutionVerified, setInstitutionVerified] = useState(false);

  const isMentor = activeRole === 'mentor';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!isSupabaseConfigured || !supabase) {
      setFeedback({
        type: 'error',
        text: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.',
      });
      return;
    }
    if (!email.trim() || !password) {
      setFeedback({ type: 'error', text: 'Enter your email and password.' });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;

      // Fast role mismatch guard using auth user_metadata first, falling back to DB only when needed
      if (data.user) {
        const metaRole = data.user.user_metadata?.requested_role as string | undefined;
        let resolvedRole = metaRole;
        if (!resolvedRole || (isMentor && resolvedRole !== 'mentor') || (!isMentor && resolvedRole !== 'student')) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', data.user.id)
            .maybeSingle();
          if (prof?.role) resolvedRole = prof.role;
        }

        if (resolvedRole && resolvedRole !== 'admin') {
          if (isMentor && resolvedRole !== 'mentor') {
            await supabase.auth.signOut();
            setFeedback({
              type: 'error',
              text: 'This email is registered as a Student account. Switch to Student Sign In, or register a separate Mentor account under Registration.',
            });
            return;
          }
          if (!isMentor && resolvedRole !== 'student') {
            await supabase.auth.signOut();
            setFeedback({
              type: 'error',
              text: 'This email is registered as a Mentor account. Switch to Mentor Sign In above.',
            });
            return;
          }
        }
      }

      onAuthSuccess();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to sign in.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!isSupabaseConfigured || !supabase) {
      setFeedback({
        type: 'error',
        text: 'Supabase is not configured yet. Configure .env.local before registering accounts.',
      });
      return;
    }
    if (!fullName.trim() || !email.trim() || !password || !university.trim() || !department.trim()) {
      setFeedback({
        type: 'error',
        text: 'Please fill in Full Name, Email, Password, University, and Department.',
      });
      return;
    }
    if (password.length < 8) {
      setFeedback({ type: 'error', text: 'Password must be at least 8 characters long.' });
      return;
    }
    if (isMentor && !institutionVerified) {
      setFeedback({
        type: 'error',
        text: 'Please confirm institutional verification to submit a Mentor account.',
      });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            full_name: fullName.trim(),
            requested_role: isMentor ? 'mentor' : 'student',
            phone: phone.trim() || null,
            university: university.trim(),
            department: department.trim(),
            year_of_study: isMentor ? undefined : yearOfStudy,
            student_code: !isMentor && studentCode.trim() ? studentCode.trim() : null,
            designation: isMentor ? designation.trim() : undefined,
            institution_verified: isMentor ? institutionVerified : false,
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        if (inviteCode.trim()) {
          void supabase
            .from('team_invitations')
            .update({
              claimed_by: data.user?.id ?? null,
              claimed_at: new Date().toISOString(),
              consent_confirmed: true,
            })
            .eq('invite_code', inviteCode.trim())
            .is('claimed_by', null);
        }
        onAuthSuccess();
      } else if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setFeedback({
          type: 'info',
          text: 'An account with this email already exists. Try signing in below, or click "Resend verification email".',
        });
        setTab('login');
      } else {
        setFeedback({
          type: 'success',
          text: isMentor
            ? 'Verification email requested via Supabase Auth. After confirming your email, an Administrator must approve your mentor account.'
            : 'Verification email requested via Supabase Auth. Please check your inbox (and Spam) and click the confirmation link before signing in.',
        });
        setTab('login');
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Registration failed.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setFeedback(null);
    if (!isSupabaseConfigured || !supabase) return;
    if (!email.trim()) {
      setFeedback({ type: 'error', text: 'Enter your registered email address first.' });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      setFeedback({
        type: 'success',
        text: 'Confirmation email re-sent via Supabase Auth. Check Inbox and Spam.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to resend verification email.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-slate-800">
      <SupabaseSetupBanner />
      <PublicNavbar
        currentRoute={isMentor ? 'auth-mentor' : 'auth-student'}
        onNavigate={onNavigate}
      />

      <main className="relative flex-1 flex items-center justify-center px-4 py-8 sm:py-12 overflow-hidden">
        <img
          src="/images/auth-university-students.jpg"
          alt="Students walking across university campus"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#F7F9FC]/75 via-[#E8F2FC]/65 to-[#DFF4EA]/75 backdrop-blur-[1px]" />

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-5xl rounded-3xl overflow-hidden shadow-2xl border border-[#204F78]/15 grid lg:grid-cols-12"
        >
          {/* Left Glass Brand & Story Panel */}
          <div className="lg:col-span-5 bg-[#123352] bg-gradient-to-br from-[#123352]/95 via-[#19456E]/95 to-[#116962]/95 backdrop-blur-xl text-white p-7 sm:p-9 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-white/15">
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 flex items-center justify-center shrink-0">
                  <img
                    src="/images/sanket-logo-light.png"
                    alt="SANKETRA logo"
                    className="w-full h-full object-contain"
                  />
                </span>
                <div>
                  <div className="font-heading text-xl font-extrabold tracking-tight leading-none">
                    SANKETRA
                  </div>
                  <div className="text-[11px] text-[#DFF4EA]/90 mt-1">
                    Beyond Prediction. Into Prevention.
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-bold uppercase tracking-wider text-[#DFF4EA]">
                  {isMentor ? 'Faculty Mentor Portal' : 'Student Companion Portal'}
                </span>
                <h2 className="font-heading text-2xl sm:text-[26px] font-bold leading-snug">
                  {isMentor
                    ? 'Notice routine shifts early and coordinate caring support.'
                    : 'Every student deserves a calm, judgment-free space to be heard.'}
                </h2>
                <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                  {isMentor
                    ? 'Review explainable student alerts, schedule advising touchpoints, and connect advisees with campus support teams in real time.'
                    : 'Share voluntary check-ins in your preferred language, follow personal routine trends, and stay in control of privacy.'}
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                {[
                  {
                    icon: Compass,
                    title: 'Personal Baseline Intelligence',
                    desc: 'Compares against your own routine—never peer rankings.',
                  },
                  {
                    icon: HeartHandshake,
                    title: 'Human-First Coordination',
                    desc: 'Direct mentor check-ins and campus support referrals.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Privacy & Consent Controls',
                    desc: 'Students decide what routine and check-in context is shared.',
                  },
                ].map((feat) => {
                  const FeatIcon = feat.icon;
                  return (
                    <div
                      key={feat.title}
                      className="flex items-start gap-3 p-3 rounded-2xl bg-white/10 border border-white/10"
                    >
                      <span className="w-8 h-8 rounded-xl bg-[#159A91]/40 text-[#DFF4EA] flex items-center justify-center shrink-0">
                        <FeatIcon className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="text-xs font-bold text-white">{feat.title}</div>
                        <div className="text-[11px] text-white/75 mt-0.5">{feat.desc}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-white/15 flex items-center justify-between text-[11px] text-white/75">
              <span>Team 91 · Track 02 Prototype</span>
              <span>ServiceNow Co-Innovation Day</span>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 bg-white/95 backdrop-blur-xl p-6 sm:p-9 space-y-5 flex flex-col justify-center">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2.5 lg:hidden mb-2">
                <img
                  src="/images/sanket-logo.png"
                  alt="SANKETRA logo"
                  className="w-9 h-9 object-contain"
                />
                <span className="font-heading font-bold text-lg text-[#204F78]">SANKETRA</span>
              </div>
              <h1 className="font-heading text-2xl sm:text-[28px] font-bold text-[#204F78]">
                {tab === 'login' ? 'Sign In to SANKETRA' : 'Create Your Account'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500">
                {isMentor
                  ? 'Faculty mentors & advisors supporting student wellbeing'
                  : 'Voluntary check-ins, personal routine insights & human support'}
              </p>
            </div>

            {/* Primary Tabs: Sign In | Registration */}
            <div className="grid grid-cols-2 p-1 bg-[#F1F5F9] rounded-xl border border-slate-200/80">
              {(['login', 'register'] as AuthTab[]).map((t) => {
                const isActive = tab === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setTab(t);
                      setFeedback(null);
                    }}
                    className={`relative py-2 rounded-lg text-sm font-semibold transition-colors ${
                      isActive ? 'text-white' : 'text-slate-600 hover:text-[#204F78]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="auth-tab-pill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#204F78] shadow-sm"
                      />
                    )}
                    <span className="relative z-10">
                      {t === 'login' ? 'Sign In' : 'Registration'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Role Toggle: Student | Mentor */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setActiveRole('student');
                  setFeedback(null);
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                  !isMentor
                    ? 'bg-[#E8F2FC] border-[#2879B5] text-[#204F78] shadow-sm'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                <GraduationCap className="w-4 h-4" />
                {tab === 'login' ? 'Student Sign In' : 'Student Registration'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveRole('mentor');
                  setFeedback(null);
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                  isMentor
                    ? 'bg-[#DFF4EA] border-[#159A91] text-[#117A72] shadow-sm'
                    : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                }`}
              >
                <UserCheck className="w-4 h-4" />
                {tab === 'login' ? 'Mentor Sign In' : 'Mentor Registration'}
              </button>
            </div>

            {isMentor && tab === 'register' && (
              <div className="px-3.5 py-2.5 rounded-xl bg-[#FEF6E6] border border-[#F5DDA9] text-xs text-[#784E00]">
                Mentor accounts require Administrator approval before student records become visible.
              </div>
            )}

            {feedback && (
              <div
                className={`p-3.5 rounded-xl text-xs sm:text-sm flex items-start gap-2.5 ${
                  feedback.type === 'success'
                    ? 'bg-[#DFF4EA] text-[#117A72] border border-[#A5DEC4]'
                    : feedback.type === 'info'
                    ? 'bg-[#E8F2FC] text-[#204F78] border border-[#C3DCF4]'
                    : 'bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <AnimatePresence mode="wait">
              {tab === 'login' ? (
                <motion.form
                  key="login-form"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={handleLogin}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {isMentor ? 'Official Email' : 'Email Address'}
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={isMentor ? 'mentor@university.edu' : 'student@university.edu'}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC] focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5] transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-semibold text-slate-700">Password</label>
                      <button
                        type="button"
                        onClick={() => onNavigate('forgot-password')}
                        className="text-xs text-[#2879B5] font-semibold hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 bg-[#F8FAFC] focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5] transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-[#204F78] p-0.5"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-3 rounded-xl text-white font-semibold text-sm shadow-sm flex items-center justify-center gap-2 transition-all ${
                      isMentor
                        ? 'bg-[#204F78] hover:bg-[#193f60]'
                        : 'bg-[#159A91] hover:bg-[#118078]'
                    } disabled:opacity-60`}
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {loading
                        ? isMentor
                          ? 'Signing in...'
                          : 'Logging in...'
                        : isMentor
                        ? 'Sign In as Mentor'
                        : 'Sign In as Student'}
                    </span>
                    {!loading && <ArrowRight className="w-4 h-4" />}
                  </button>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      New user?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setTab('register');
                          setFeedback(null);
                        }}
                        className="font-semibold text-[#159A91] hover:underline"
                      >
                        Register here
                      </button>
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleResendVerification()}
                      className="hover:text-[#204F78] hover:underline"
                    >
                      Resend verification email
                    </button>
                  </div>
                </motion.form>
              ) : (
                <motion.form
                  key="register-form"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={handleRegister}
                  className="space-y-3.5"
                >
              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {isMentor ? 'Official Email *' : 'Email Address *'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={isMentor ? 'faculty@university.edu' : 'student@university.edu'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password (min 8 chars) *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create password"
                      className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-[#204F78] p-0.5"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    University *
                  </label>
                  <input
                    type="text"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    placeholder="University name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Department *
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="Computer Science"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                  />
                </div>
              </div>

              {!isMentor ? (
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Year of Study *
                    </label>
                    <select
                      value={yearOfStudy}
                      onChange={(e) => setYearOfStudy(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                    >
                      <option>First Year</option>
                      <option>Second Year</option>
                      <option>Third Year</option>
                      <option>Fourth Year</option>
                      <option>Postgraduate</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Student ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={studentCode}
                      onChange={(e) => setStudentCode(e.target.value)}
                      placeholder="STU2026-001"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Designation *
                    </label>
                    <input
                      type="text"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="Faculty Advisor / Counsellor"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                    />
                  </div>
                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F7F9FC] border border-slate-200 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={institutionVerified}
                      onChange={(e) => setInstitutionVerified(e.target.checked)}
                      className="mt-0.5 rounded text-[#159A91]"
                    />
                    <span>I confirm I am an authorised university faculty mentor or advisor.</span>
                  </label>
                </div>
              )}

              <div>
                <button
                  type="button"
                  onClick={() => setShowInvite((p) => !p)}
                  className="text-xs font-medium text-[#2879B5] hover:underline inline-flex items-center gap-1"
                >
                  Have a Team 91 demo invite code?
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${showInvite ? 'rotate-180' : ''}`}
                  />
                </button>
                {showInvite && (
                  <input
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="Enter admin-issued invite code (optional)"
                    className="mt-2 w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs bg-[#F7F9FC]"
                  />
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-[#204F78] hover:bg-[#193f60] disabled:opacity-60 text-white font-semibold text-sm transition-colors"
              >
                {loading
                  ? 'Creating account...'
                  : isMentor
                  ? 'Submit Mentor Registration'
                  : 'Create Student Account'}
              </button>

              <div className="pt-2 text-center text-xs text-slate-600 border-t border-slate-100">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setTab('login');
                    setFeedback(null);
                  }}
                  className="font-semibold text-[#2879B5] hover:underline"
                >
                  Sign in here
                </button>
              </div>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </main>
    </div>
  );
};
