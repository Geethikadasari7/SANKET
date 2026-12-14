import React from 'react';
import {
  Compass,
  GraduationCap,
  HeartHandshake,
  LogOut,
  Menu,
  RotateCcw,
  UserCheck,
  X,
} from 'lucide-react';
import { useSanketra } from '../context/SanketraContext';

interface NavbarProps {
  showMobileMenuButton?: boolean;
  mobileMenuOpen?: boolean;
  onToggleMobileMenu?: () => void;
  demoGuideOpen?: boolean;
  onToggleDemoGuide?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  showMobileMenuButton = false,
  mobileMenuOpen = false,
  onToggleMobileMenu,
  demoGuideOpen = false,
  onToggleDemoGuide,
}) => {
  const {
    state,
    setScreenMode,
    setActiveRole,
    setStudentNav,
    setMentorNav,
    logoutToHero,
    resetDemoData,
  } = useSanketra();

  const isLoggedIn = state.loggedIn;
  const isStudent = state.activeRole === 'student';
  const unreadMentorCount = state.mentorNotifications.filter((n) => !n.reviewed).length;

  const isHomeActive = isLoggedIn
    ? state.screenMode === 'app' &&
      (isStudent ? state.studentNav === 'home' : state.mentorNav === 'overview')
    : state.screenMode === 'hero';

  const isAboutActive = state.screenMode === 'about';

  const handleHomeClick = () => {
    if (isLoggedIn) {
      setScreenMode('app');
      if (isStudent) setStudentNav('home');
      else setMentorNav('overview');
    } else {
      setScreenMode('hero');
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand + Home & About Us */}
        <div className="flex items-center gap-3 sm:gap-6">
          <div className="flex items-center gap-2">
            {showMobileMenuButton && onToggleMobileMenu && (
              <button
                type="button"
                onClick={onToggleMobileMenu}
                className="lg:hidden p-2 rounded-xl text-[#1F4E79] hover:bg-slate-100"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}

            <button
              type="button"
              onClick={logoutToHero}
              className="flex items-center gap-2.5 text-left group"
              title="SANKETRA Landing Page"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1F4E79] to-[#0D9488] flex items-center justify-center shrink-0 shadow-sm">
                <HeartHandshake className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-heading font-bold text-lg text-[#1F4E79] tracking-tight group-hover:underline">
                    SANKETRA
                  </span>
                  <span className="hidden lg:inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E8F2FC] text-[#1F4E79] border border-[#BBD6F2]">
                    Track 02
                  </span>
                </div>
                <p className="hidden md:block text-[10px] text-[#0D9488] font-medium leading-none">
                  Beyond Prediction. Into Prevention.
                </p>
              </div>
            </button>
          </div>

          <nav className="flex items-center gap-1" aria-label="Top navigation">
            <button
              type="button"
              onClick={handleHomeClick}
              className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                isHomeActive
                  ? 'bg-[#E8F2FC] text-[#1F4E79] border border-[#BBD6F2]'
                  : 'text-slate-600 hover:text-[#1F4E79] hover:bg-slate-100'
              }`}
            >
              Home
            </button>

            <button
              type="button"
              onClick={() => setScreenMode('about')}
              className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                isAboutActive
                  ? 'bg-[#F4EBFA] text-[#7D3C98] border border-[#DFC7EE]'
                  : 'text-slate-600 hover:text-[#1F4E79] hover:bg-slate-100'
              }`}
            >
              About Us
            </button>
          </nav>
        </div>

        {/* Right Controls */}
        {!isLoggedIn ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScreenMode('student-login')}
              className={`px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                state.screenMode === 'student-login'
                  ? 'bg-[#E4F7F4] text-[#0D9488] border border-[#A7E5DF]'
                  : 'text-[#1F4E79] hover:bg-slate-100'
              }`}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => setScreenMode('mentor-login')}
              className="px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#1F4E79] hover:bg-[#173c5e] text-white shadow-sm transition"
            >
              Mentor Login
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {onToggleDemoGuide && (
              <button
                type="button"
                onClick={onToggleDemoGuide}
                className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  demoGuideOpen
                    ? 'bg-[#FEF5E4] text-[#B45309] border-[#F8DDA9]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
                title="Show 2-minute live pitch walkthrough steps"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>2-Min Demo Guide</span>
              </button>
            )}

            <div className="hidden sm:inline-flex items-center p-1 rounded-2xl bg-slate-100 border border-slate-200">
              <button
                type="button"
                onClick={() => setActiveRole('student')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition ${
                  isStudent
                    ? 'bg-[#0D9488] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#1F4E79]'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Student</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveRole('mentor')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition ${
                  !isStudent
                    ? 'bg-[#1F4E79] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#1F4E79]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Mentor</span>
                {unreadMentorCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                      !isStudent ? 'bg-[#D97706] text-white' : 'bg-[#C0392B] text-white'
                    }`}
                  >
                    {unreadMentorCount}
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={logoutToHero}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#1F4E79] bg-[#E8F2FC] hover:bg-[#d6e7fa] border border-[#BBD6F2] transition"
              title="Sign out back to Hero page"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>

            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 hover:text-[#C0392B] hover:bg-[#FDECEA]/60 transition"
              title="Reset demo data"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Reset</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
