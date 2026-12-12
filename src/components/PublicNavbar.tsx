import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type PublicRoute =
  | 'home'
  | 'about'
  | 'contact'
  | 'auth-student'
  | 'auth-mentor'
  | 'register'
  | 'forgot-password'
  | 'reset-password'
  | 'dashboard';

interface PublicNavbarProps {
  currentRoute: PublicRoute;
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
  transparent?: boolean;
}

export const PublicNavbar: React.FC<PublicNavbarProps> = ({
  currentRoute,
  onNavigate,
  transparent = false,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (route: PublicRoute, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 ${
        transparent
          ? 'bg-[#204F78]/95 backdrop-blur-md border-b border-white/15 text-white'
          : 'bg-white/95 backdrop-blur-md border-b border-slate-200/80 text-[#204F78]'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <button
          onClick={() => handleLink('home')}
          className="flex items-center gap-2.5 text-left focus:outline-none group"
        >
          <div
            className={`w-11 h-11 flex items-center justify-center transition-transform group-hover:scale-105 shrink-0 ${
              transparent ? 'rounded-xl bg-white p-0.5 shadow-sm' : ''
            }`}
          >
            <img
              src="/images/sanket-logo.png"
              alt="SANKET logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <span className="font-heading font-bold text-lg tracking-tight block leading-none">
              SANKET
            </span>
            <span
              className={`text-[11px] font-medium block mt-0.5 ${
                transparent ? 'text-[#DFF4EA]' : 'text-[#159A91]'
              }`}
            >
              Beyond Prediction. Into Prevention.
            </span>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1 text-sm font-medium">
          <button
            onClick={() => handleLink('home')}
            className={`px-3 py-2 rounded-lg transition-colors ${
              currentRoute === 'home'
                ? transparent
                  ? 'bg-white/15 text-white'
                  : 'bg-[#F0E8F8] text-[#204F78]'
                : transparent
                ? 'text-white/85 hover:text-white hover:bg-white/10'
                : 'text-slate-600 hover:text-[#204F78] hover:bg-slate-100'
            }`}
          >
            Home
          </button>
          <button
            onClick={() => handleLink('home', 'care-journey')}
            className={`px-3 py-2 rounded-lg transition-colors ${
              transparent
                ? 'text-white/85 hover:text-white hover:bg-white/10'
                : 'text-slate-600 hover:text-[#204F78] hover:bg-slate-100'
            }`}
          >
            Care Journey
          </button>
          <button
            onClick={() => handleLink('about')}
            className={`px-3 py-2 rounded-lg transition-colors ${
              currentRoute === 'about'
                ? transparent
                  ? 'bg-white/15 text-white'
                  : 'bg-[#F0E8F8] text-[#204F78]'
                : transparent
                ? 'text-white/85 hover:text-white hover:bg-white/10'
                : 'text-slate-600 hover:text-[#204F78] hover:bg-slate-100'
            }`}
          >
            About Us
          </button>
          <button
            onClick={() => handleLink('contact')}
            className={`px-3 py-2 rounded-lg transition-colors ${
              currentRoute === 'contact'
                ? transparent
                  ? 'bg-white/15 text-white'
                  : 'bg-[#F0E8F8] text-[#204F78]'
                : transparent
                ? 'text-white/85 hover:text-white hover:bg-white/10'
                : 'text-slate-600 hover:text-[#204F78] hover:bg-slate-100'
            }`}
          >
            Contact Us
          </button>
        </nav>

        {/* Auth Action */}
        <div className="hidden lg:flex items-center gap-2.5">
          <button
            onClick={() => handleLink('auth-student')}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#159A91] text-white hover:bg-[#118078] transition-colors shadow-sm"
          >
            Login / Sign Up
          </button>
        </div>

        {/* Mobile menu toggle */}
        <button
          onClick={() => setMobileOpen((p) => !p)}
          aria-label="Toggle navigation menu"
          className={`lg:hidden p-2 rounded-lg ${
            transparent ? 'text-white hover:bg-white/10' : 'text-[#204F78] hover:bg-slate-100'
          }`}
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div
          className={`lg:hidden px-4 pb-4 pt-2 space-y-1 border-t ${
            transparent ? 'bg-[#204F78] border-white/15' : 'bg-white border-slate-200'
          }`}
        >
          <button
            onClick={() => handleLink('home')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-black/5"
          >
            Home
          </button>
          <button
            onClick={() => handleLink('home', 'care-journey')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-black/5"
          >
            Care Journey
          </button>
          <button
            onClick={() => handleLink('about')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-black/5"
          >
            About Us
          </button>
          <button
            onClick={() => handleLink('contact')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-black/5"
          >
            Contact Us
          </button>
          <div className="pt-2 flex flex-col gap-2">
            <button
              onClick={() => handleLink('auth-student')}
              className="w-full px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#159A91] text-white"
            >
              Login / Sign Up
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
