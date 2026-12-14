import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  CheckCircle2,
  Circle,
  FileHeart,
  GraduationCap,
  LayoutDashboard,
  RotateCcw,
  Route,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useSanketra } from '../context/SanketraContext';
import { MentorNavTab, StudentNavTab } from '../types/sanketra';
import { Navbar } from './Navbar';

const STUDENT_NAV: Array<{
  id: StudentNavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  { id: 'home', label: 'Home', icon: GraduationCap, accent: 'text-[#2980B9]' },
  { id: 'checkin', label: 'Check-in & Help', icon: FileHeart, accent: 'text-[#C0392B]' },
  { id: 'wellbeing', label: 'My Trends', icon: Activity, accent: 'text-[#7D3C98]' },
  { id: 'journey', label: 'Support Progress', icon: Route, accent: 'text-[#0D9488]' },
  { id: 'privacy', label: 'Privacy', icon: ShieldCheck, accent: 'text-[#16A05D]' },
];

const MENTOR_NAV: Array<{
  id: MentorNavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  { id: 'overview', label: 'Priority Queue', icon: LayoutDashboard, accent: 'text-[#C0392B]' },
  { id: 'students', label: 'Student Action Plan', icon: Users, accent: 'text-[#1F4E79]' },
  { id: 'referrals', label: 'Referrals & Follow-ups', icon: Calendar, accent: 'text-[#0D9488]' },
  { id: 'insights', label: 'Campus Summary', icon: BarChart3, accent: 'text-[#7D3C98]' },
];

export const LayoutShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    state,
    activeStudent,
    toastMessage,
    clearToast,
    setStudentNav,
    setMentorNav,
    setActiveRole,
    setSelectedMentorStudentId,
    resetDemoData,
  } = useSanketra();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoGuideOpen, setDemoGuideOpen] = useState(false);

  const isStudent = state.activeRole === 'student';
  const unreadMentorCount = state.mentorNotifications.filter((n) => !n.reviewed).length;
  const unreadStudentCount = state.studentNotifications.filter(
    (n) => n.studentId === activeStudent.id && !n.read
  ).length;
  const openTasksCount =
    state.referrals.filter((r) => !r.acknowledged || r.appointmentStatus === 'Pending Scheduling')
      .length + state.followUps.filter((f) => !f.completed).length;

  const normalizedStudentNav: StudentNavTab =
    state.studentNav === 'request-support' || state.studentNav === 'services'
      ? 'checkin'
      : state.studentNav === 'notifications'
        ? 'journey'
        : state.studentNav;

  const normalizedMentorNav: MentorNavTab =
    state.mentorNav === 'notifications' || state.mentorNav === 'support-requests'
      ? 'overview'
      : state.mentorNav === 'calendar'
        ? 'referrals'
        : state.mentorNav;

  const getBadge = (id: string) => {
    if (isStudent && id === 'journey' && unreadStudentCount > 0) return unreadStudentCount;
    if (!isStudent && id === 'overview' && unreadMentorCount > 0) return unreadMentorCount;
    if (!isStudent && id === 'referrals' && openTasksCount > 0) return openTasksCount;
    return null;
  };

  // Live 2-min demo checklist derived from Rahul's state
  const rahul = state.students.find((s) => s.id === 'STU2026-001') ?? activeStudent;
  const rahulNewCheckin = state.checkIns.some((c) => c.studentId === 'STU2026-001' && c.id !== 'CHK-000');
  const rahulContacted = rahul.journeySteps.find((s) => s.key === 'contacted')?.done;
  const rahulReferred = rahul.journeySteps.find((s) => s.key === 'referred')?.done;
  const rahulAppt = rahul.journeySteps.find((s) => s.key === 'appointment')?.done;

  const demoChecklist = [
    {
      label: '1. Submit Rahul Check-in',
      done: rahulNewCheckin,
      go: () => {
        setActiveRole('student');
        setStudentNav('checkin');
      },
    },
    {
      label: '2. Switch to Mentor Alert',
      done: rahulNewCheckin && !isStudent,
      go: () => {
        setActiveRole('mentor');
        setMentorNav('overview');
      },
    },
    {
      label: '3. Record Mentor Talk',
      done: Boolean(rahulContacted),
      go: () => {
        setActiveRole('mentor');
        setSelectedMentorStudentId('STU2026-001');
        setMentorNav('students');
      },
    },
    {
      label: '4. Refer Academic Support',
      done: Boolean(rahulReferred),
      go: () => {
        setActiveRole('mentor');
        setSelectedMentorStudentId('STU2026-001');
        setMentorNav('students');
      },
    },
    {
      label: '5. Confirm & Book Slot',
      done: Boolean(rahulAppt),
      go: () => {
        setActiveRole('mentor');
        setMentorNav('referrals');
      },
    },
    {
      label: '6. Show Student Progress',
      done: Boolean(rahulAppt) && isStudent,
      go: () => {
        setActiveRole('student');
        setStudentNav('journey');
      },
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#263431]">
      <Navbar
        showMobileMenuButton
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
        demoGuideOpen={demoGuideOpen}
        onToggleDemoGuide={() => setDemoGuideOpen(!demoGuideOpen)}
      />

      {/* Optional Interactive 2-Minute Live Demo Guide */}
      {demoGuideOpen && (
        <div className="bg-[#FEF5E4]/80 border-b border-[#F8DDA9]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[#B45309] mr-1">
                Live Pitch Flow:
              </span>
              {demoChecklist.map((step) => (
                <button
                  key={step.label}
                  type="button"
                  onClick={step.go}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                    step.done
                      ? 'bg-[#E6F4EA] text-[#16A05D] border-[#A7DFB9]'
                      : 'bg-white text-[#1F4E79] border-slate-200 hover:border-[#1F4E79]'
                  }`}
                >
                  {step.done ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-slate-400" />
                  )}
                  <span>{step.label}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setDemoGuideOpen(false)}
              className="text-xs font-semibold text-[#B45309] hover:underline"
            >
              Hide
            </button>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex gap-6 px-4 sm:px-6 py-6 pb-24 lg:pb-10">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div
                className={`w-10 h-10 rounded-full font-heading font-bold flex items-center justify-center text-sm ${
                  isStudent
                    ? 'bg-[#E8F2FC] text-[#1F4E79]'
                    : 'bg-[#1F4E79] text-white'
                }`}
              >
                {isStudent ? activeStudent.avatarInitials : 'PM'}
              </div>
              <div className="min-w-0">
                <p className="font-heading font-semibold text-sm text-[#1F4E79] truncate">
                  {isStudent ? activeStudent.name : 'Priya Menon'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {isStudent ? `${activeStudent.year} · ${activeStudent.programme}` : 'Faculty Mentor · Demo'}
                </p>
              </div>
            </div>

            <nav className="space-y-1" aria-label="Main navigation">
              {(isStudent ? STUDENT_NAV : MENTOR_NAV).map((item) => {
                const Icon = item.icon;
                const active = isStudent
                  ? normalizedStudentNav === item.id
                  : normalizedMentorNav === item.id;
                const badge = getBadge(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      isStudent
                        ? setStudentNav(item.id as StudentNavTab)
                        : setMentorNav(item.id as MentorNavTab)
                    }
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition ${
                      active
                        ? 'bg-[#1F4E79] text-white font-semibold shadow-sm'
                        : 'text-slate-700 hover:bg-slate-100 font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${active ? 'text-[#A7E5DF]' : item.accent}`} />
                      <span>{item.label}</span>
                    </span>
                    {badge !== null && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          active ? 'bg-[#D97706] text-white' : 'bg-[#FDECEA] text-[#C0392B]'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="bg-gradient-to-br from-[#E8F2FC] to-[#E4F7F4] rounded-2xl p-4 border border-[#BBD6F2] text-xs space-y-1.5">
            <p className="font-semibold text-[#1F4E79]">Responsible Care</p>
            <p className="text-slate-600 leading-relaxed">
              Personal routine only · Zero risk scores · Consent-first human support.
            </p>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div className="fixed inset-0 bg-black/30" onClick={() => setMobileMenuOpen(false)} />
            <div className="relative w-72 max-w-[85vw] bg-white p-5 flex flex-col justify-between z-50 shadow-xl">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-heading font-bold text-lg text-[#1F4E79]">SANKETRA</span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 rounded-lg hover:bg-slate-100"
                  >
                    <X className="w-5 h-5 text-[#1F4E79]" />
                  </button>
                </div>

                <nav className="space-y-1">
                  {(isStudent ? STUDENT_NAV : MENTOR_NAV).map((item) => {
                    const Icon = item.icon;
                    const active = isStudent
                      ? normalizedStudentNav === item.id
                      : normalizedMentorNav === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (isStudent) setStudentNav(item.id as StudentNavTab);
                          else setMentorNav(item.id as MentorNavTab);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm ${
                          active
                            ? 'bg-[#1F4E79] text-white font-semibold'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#E8F2FC] text-[#1F4E79] text-sm font-semibold"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Demo Data
              </button>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0">{children}</main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-slate-200 px-2 py-1.5 flex justify-around">
        {(isStudent ? STUDENT_NAV : MENTOR_NAV).map((item) => {
          const Icon = item.icon;
          const active = isStudent
            ? normalizedStudentNav === item.id
            : normalizedMentorNav === item.id;
          const badge = getBadge(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                isStudent
                  ? setStudentNav(item.id as StudentNavTab)
                  : setMentorNav(item.id as MentorNavTab)
              }
              className={`relative flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium ${
                active ? 'text-[#1F4E79] font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[64px]">{item.label.split(' ')[0]}</span>
              {badge !== null && (
                <span className="absolute -top-0.5 right-1 w-4 h-4 rounded-full bg-[#C0392B] text-white text-[9px] font-bold flex items-center justify-center">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 max-w-sm bg-[#1F4E79] text-white px-4 py-3 rounded-2xl shadow-lg flex items-center gap-3 border border-[#0D9488]">
          <Sparkles className="w-4 h-4 text-[#A7E5DF] shrink-0" />
          <p className="text-xs sm:text-sm flex-1">{toastMessage}</p>
          <button
            type="button"
            onClick={clearToast}
            className="text-[#A7E5DF] hover:text-white text-xs font-semibold"
          >
            OK
          </button>
        </div>
      )}
    </div>
  );
};
