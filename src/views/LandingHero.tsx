import React from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { useSanketra } from '../context/SanketraContext';
import { Navbar } from '../components/Navbar';

export const LandingHero: React.FC = () => {
  const { state, setScreenMode } = useSanketra();
  const unreadAlerts = state.mentorNotifications.filter((n) => !n.reviewed).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#263431]">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-10 sm:py-12 flex flex-col justify-center space-y-10">
        {/* Hero Header */}
        <section className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-[#1F4E79] shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#0D9488]" />
            ServiceNow Co-Innovation Day · Track 02 Early Warning System
          </div>

          <h1 className="font-heading text-3xl sm:text-5xl font-bold text-[#1F4E79] tracking-tight leading-tight">
            Beyond Prediction.{' '}
            <span className="text-[#0D9488]">Into Prevention.</span>
          </h1>

          <p className="text-sm sm:text-lg text-slate-600 leading-relaxed">
            SANKETRA notices drops in a student’s normal routine, listens through voluntary check-ins, and helps mentors connect students to the right campus team—without scores or labels.
          </p>

          {/* 5-Stage Colorful Workflow Pills matching Slide 2 */}
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            {[
              { label: 'Notice', bg: 'bg-[#2980B9]' },
              { label: 'Listen', bg: 'bg-[#7D3C98]' },
              { label: 'Understand', bg: 'bg-[#0D9488]' },
              { label: 'Connect', bg: 'bg-[#E67E22]' },
              { label: 'Follow Up', bg: 'bg-[#16A05D]' },
            ].map((pill, idx) => (
              <React.Fragment key={pill.label}>
                <span
                  className={`${pill.bg} text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold shadow-sm`}
                >
                  {pill.label}
                </span>
                {idx < 4 && <ArrowRight className="w-3.5 h-3.5 text-slate-400" />}
              </React.Fragment>
            ))}
          </div>
        </section>

        {/* Separate Student & Mentor Portal Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl w-full mx-auto">
          {/* Student Card */}
          <div className="bg-white rounded-3xl p-7 border border-slate-200 border-t-4 border-t-[#0D9488] shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#E4F7F4] text-[#0D9488] flex items-center justify-center">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#E4F7F4] text-[#0D9488]">
                  Student View
                </span>
              </div>

              <div>
                <h2 className="font-heading text-xl font-bold text-[#1F4E79]">
                  Student Portal
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Sign in as <strong>Rahul Sharma</strong> (or any demo student) to share check-ins, view your routine, and track your support.
                </p>
              </div>

              <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0" />
                  <span>1-minute stigma-free mood & concern check-in</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0" />
                  <span>Direct help request across 4 campus offices</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0D9488] shrink-0" />
                  <span>Live 8-step journey tracker & privacy toggles</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setScreenMode('student-login')}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#0D9488] hover:bg-[#0b7e73] text-white font-heading font-semibold text-sm shadow-sm transition"
            >
              <span>Student Login</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Mentor Card */}
          <div className="bg-white rounded-3xl p-7 border border-slate-200 border-t-4 border-t-[#1F4E79] shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-[#E8F2FC] text-[#1F4E79] flex items-center justify-center">
                  <UserCheck className="w-6 h-6" />
                </div>
                {unreadAlerts > 0 ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full bg-[#FDECEA] text-[#C0392B]">
                    <Bell className="w-3.5 h-3.5" />
                    {unreadAlerts} Alerts Ready
                  </span>
                ) : (
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#E8F2FC] text-[#1F4E79]">
                    Mentor View
                  </span>
                )}
              </div>

              <div>
                <h2 className="font-heading text-xl font-bold text-[#1F4E79]">
                  Mentor Portal
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Sign in as <strong>Priya Menon</strong> to review plain-English alerts, record 1-on-1 talks, and manage referrals.
                </p>
              </div>

              <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#1F4E79] shrink-0" />
                  <span>Explainable baseline alerts (zero AI risk labels)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#1F4E79] shrink-0" />
                  <span>Guided 4-step talk, referral, booking & follow-up</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#1F4E79] shrink-0" />
                  <span>8 fictional student records & campus insights</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => setScreenMode('mentor-login')}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#1F4E79] hover:bg-[#173c5e] text-white font-heading font-semibold text-sm shadow-sm transition"
            >
              <span>Mentor Login</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Boxless Colorful Challenge Scenario Strip matching Slide 1 */}
        <section className="max-w-4xl w-full mx-auto pt-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#7D3C98] text-center mb-4">
            Why Universities Need SANKETRA (ServiceNow Scenario)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5">
            {[
              { val: '+40%', label: 'Mental-health referrals', bar: 'border-l-[#C0392B]', txt: 'text-[#C0392B]', icoBg: 'bg-[#FDECEA]', Icon: TrendingUp },
              { val: '12', label: 'Disconnected departments', bar: 'border-l-[#2980B9]', txt: 'text-[#2980B9]', icoBg: 'bg-[#E8F2FC]', Icon: Layers },
              { val: '3 WEEKS', label: 'First appointment wait', bar: 'border-l-[#D97706]', txt: 'text-[#D97706]', icoBg: 'bg-[#FEF5E4]', Icon: Clock },
              { val: 'UNDERSTAFFED', label: 'Support teams', bar: 'border-l-[#7D3C98]', txt: 'text-[#7D3C98]', icoBg: 'bg-[#F4EBFA]', Icon: Users },
            ].map((s) => {
              const Icon = s.Icon;
              return (
                <div
                  key={s.val}
                  className={`border-l-4 ${s.bar} pl-3 flex items-center gap-2.5`}
                >
                  <div className={`w-9 h-9 rounded-full ${s.icoBg} ${s.txt} flex items-center justify-center shrink-0`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className={`font-heading font-bold text-sm sm:text-base ${s.txt} leading-tight`}>
                      {s.val}
                    </p>
                    <p className="text-[11px] text-slate-600 leading-snug">{s.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="py-4 text-center text-xs text-slate-500 border-t border-slate-200 bg-white">
        SANKETRA Demo Prototype · Team 91 · Fictional Student Records Only
      </footer>
    </div>
  );
};
