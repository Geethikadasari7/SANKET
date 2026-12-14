import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ChevronDown, LogOut, Radio, User, X } from 'lucide-react';

export interface DrawerNavItem<T extends string> {
  id: T;
  label: string;
  icon: React.ElementType;
  badge?: number;
}

export interface ProfileDetailRow {
  label: string;
  value: string;
  accent?: boolean;
}

interface DashboardChromeProps<T extends string> {
  roleLabel: string;
  headerBgClass: string;
  drawerBgClass: string;
  navItems: DrawerNavItem<T>[];
  activeTab: T;
  onSelectTab: (tab: T) => void;
  realtimeReady: boolean;
  realtimeLabel?: string;
  userName: string;
  userEmail?: string;
  initials: string;
  profileDetails: ProfileDetailRow[];
  editProfileLabel: string;
  onOpenProfileTab: () => void;
  onLogout: () => void;
}

export function DashboardChrome<T extends string>({
  roleLabel,
  headerBgClass,
  drawerBgClass,
  navItems,
  activeTab,
  onSelectTab,
  realtimeReady,
  realtimeLabel,
  userName,
  userEmail,
  initials,
  profileDetails,
  editProfileLabel,
  onOpenProfileTab,
  onLogout,
}: DashboardChromeProps<T>) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setProfileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const currentTabItem = navItems.find((n) => n.id === activeTab);

  return (
    <>
      {/* Top Navbar */}
      <header
        className={`${headerBgClass} text-white px-4 sm:px-6 h-16 flex items-center justify-between sticky top-0 z-40 shadow-md border-b border-white/10`}
      >
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Animated 3-Line Menu Toggle */}
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label={drawerOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={drawerOpen}
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex flex-col items-center justify-center gap-[4.5px] transition-colors focus:outline-none focus:ring-2 focus:ring-[#DFF4EA]/60"
          >
            <motion.span
              animate={drawerOpen ? { rotate: 45, y: 6.5, width: 18 } : { rotate: 0, y: 0, width: 18 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              className="h-[2px] bg-white rounded-full block origin-center"
            />
            <motion.span
              animate={drawerOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1, width: 14 }}
              transition={{ duration: 0.18 }}
              className="h-[2px] bg-[#DFF4EA] rounded-full block self-start ml-[10px]"
            />
            <motion.span
              animate={drawerOpen ? { rotate: -45, y: -6.5, width: 18 } : { rotate: 0, y: 0, width: 18 }}
              transition={{ type: 'spring', stiffness: 360, damping: 26 }}
              className="h-[2px] bg-white rounded-full block origin-center"
            />
          </motion.button>

          {/* Top-Left Back to Overview Button */}
          <AnimatePresence>
            {activeTab !== ('overview' as T) && (
              <motion.button
                type="button"
                initial={{ opacity: 0, x: -8, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -8, scale: 0.9 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ x: -2 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => onSelectTab('overview' as T)}
                aria-label="Back to Overview"
                title="Back to Overview"
                className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-semibold transition-colors shadow-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Overview</span>
              </motion.button>
            )}
          </AnimatePresence>

          <button
            type="button"
            onClick={() => onSelectTab('overview' as T)}
            className="flex items-center gap-2.5 text-left focus:outline-none group"
            title="Go to Overview"
          >
            <span className="w-9 h-9 flex items-center justify-center shrink-0 transition-transform group-hover:scale-105">
              <img
                src="/images/sanket-logo-light.png"
                alt="SANKETRA logo"
                className="w-full h-full object-contain"
              />
            </span>
            <div>
              <div className="font-heading font-bold text-lg tracking-tight leading-none flex items-center gap-2">
                <span>SANKETRA</span>
                {currentTabItem && (
                  <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-md bg-white/10 text-[11px] font-medium text-[#DFF4EA]">
                    / {currentTabItem.label}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[#DFF4EA]/90 mt-0.5 hidden sm:block">
                {roleLabel}
              </div>
            </div>
          </button>
        </div>

        {/* Right Status + Profile Icon Popover Trigger */}
        <div className="flex items-center gap-2.5 relative" ref={profileRef}>
          <span
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
              realtimeReady
                ? 'bg-[#DFF4EA] text-[#117A72] border-[#A5DEC4]'
                : 'bg-white/10 text-white/85 border-white/20'
            }`}
          >
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            {realtimeReady ? realtimeLabel || 'Realtime Live' : 'Connecting...'}
          </span>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setProfileOpen((p) => !p)}
            aria-label="Open profile details and logout"
            aria-expanded={profileOpen}
            className={`inline-flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-full border transition-all ${
              profileOpen
                ? 'bg-white text-[#204F78] border-white shadow-md'
                : 'bg-white/15 hover:bg-white/25 text-white border-white/20'
            }`}
          >
            <span className="w-7 h-7 rounded-full bg-[#159A91] text-white text-xs font-bold flex items-center justify-center shadow-inner">
              {initials || <User className="w-3.5 h-3.5" />}
            </span>
            <span className="hidden sm:inline text-xs font-semibold max-w-[130px] truncate">
              {userName}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                profileOpen ? 'rotate-180' : ''
              }`}
            />
          </motion.button>

          {/* Animated Top-Right Profile Dropdown with Details + Logout */}
          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="absolute right-0 top-12 w-80 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden z-50"
              >
                <div className="bg-gradient-to-r from-[#204F78] to-[#159A91] px-4 py-3.5 text-white flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-white/20 border border-white/30 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {initials || <User className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <div className="font-heading font-bold text-sm truncate">{userName}</div>
                    <div className="text-[11px] text-white/80 truncate">{userEmail}</div>
                  </div>
                </div>

                <div className="p-4 space-y-2.5 bg-[#F7F9FC]/60">
                  {profileDetails.map((detail) => (
                    <div
                      key={detail.label}
                      className="flex items-center justify-between gap-3 text-xs py-1 border-b border-slate-100 last:border-b-0"
                    >
                      <span className="text-slate-500 font-medium">{detail.label}</span>
                      <span
                        className={`font-semibold text-right truncate max-w-[170px] ${
                          detail.accent ? 'text-[#159A91]' : 'text-[#204F78]'
                        }`}
                      >
                        {detail.value || '—'}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="p-3 bg-white border-t border-slate-100 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProfileTab();
                      setProfileOpen(false);
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#E8F2FC] hover:bg-[#d7e8fa] text-[#204F78] text-xs font-semibold transition-colors"
                  >
                    {editProfileLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Logout
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Silky Sliding Left Navigation Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-[#0B2034]/55 backdrop-blur-[3px] z-50"
            />
            <motion.aside
              initial={{ x: '-100%', opacity: 0.7 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '-100%', opacity: 0.7 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className={`fixed top-0 left-0 bottom-0 w-72 ${drawerBgClass} text-white z-50 flex flex-col shadow-2xl border-r border-white/15`}
            >
              <div className="p-5 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 flex items-center justify-center shrink-0">
                    <img
                      src="/images/sanket-logo-light.png"
                      alt="SANKETRA logo"
                      className="w-full h-full object-contain"
                    />
                  </span>
                  <div>
                    <div className="font-heading font-bold text-lg leading-none">SANKETRA</div>
                    <div className="text-[11px] text-[#DFF4EA]/90 mt-1">{roleLabel}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {navItems.map((item, idx) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      initial={{ opacity: 0, x: -14 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: 0.22,
                        delay: Math.min(idx * 0.025, 0.2),
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      whileHover={{ x: 3 }}
                      onClick={() => {
                        onSelectTab(item.id);
                        setDrawerOpen(false);
                      }}
                      className={`relative w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        active ? 'text-white' : 'text-white/80 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId={`drawer-active-pill-${roleLabel}`}
                          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#159A91] to-[#1CA99F] shadow-md -z-0"
                        />
                      )}
                      <span className="relative z-10 flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.badge ? (
                        <span className="relative z-10 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#DFF4EA] text-[#204F78]">
                          {item.badge}
                        </span>
                      ) : null}
                    </motion.button>
                  );
                })}
              </nav>

              <div className="p-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-white/90 hover:bg-white/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
