import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { PublicRoute } from './PublicNavbar';

interface SiteFooterProps {
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
  onOpenLegal: (tab: 'privacy' | 'terms') => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ onNavigate, onOpenLegal }) => {
  return (
    <footer className="mt-auto bg-[#163957] text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b border-white/15">
          {/* Brand Column */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-11 h-11 rounded-xl bg-white p-0.5 flex items-center justify-center shadow-sm shrink-0">
                <img
                  src="/images/sanket-logo.png"
                  alt="SANKET logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="font-heading font-bold text-lg tracking-tight leading-none">
                  SANKET
                </div>
                <div className="text-[11px] text-[#DFF4EA] mt-0.5">
                  Beyond Prediction. Into Prevention.
                </div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed max-w-sm">
              Helping universities notice early changes, listen to students, and connect caring support.
            </p>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#DFF4EA] bg-white/10 px-3 py-1 rounded-full border border-white/15">
              <ShieldCheck className="w-3.5 h-3.5" />
              Non-Diagnostic · Consent-Controlled · Human-Led
            </div>
          </div>

          {/* Platform Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-[#DFF4EA]">
              Platform
            </h3>
            <ul className="space-y-2 text-sm text-white/80">
              <li>
                <button
                  onClick={() => onNavigate('home')}
                  className="hover:text-white transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('home', 'care-journey')}
                  className="hover:text-white transition-colors"
                >
                  Care Journey
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('auth-student')}
                  className="hover:text-white transition-colors"
                >
                  Login / Sign Up
                </button>
              </li>
            </ul>
          </div>

          {/* Company / Team Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-[#DFF4EA]">
              Team 91
            </h3>
            <ul className="space-y-2 text-sm text-white/80">
              <li>
                <button
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('about', 'team-91')}
                  className="hover:text-white transition-colors"
                >
                  Meet Team 91
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigate('contact')}
                  className="hover:text-white transition-colors"
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          {/* Legal & Ethics */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-[#DFF4EA]">
              Trust & Governance
            </h3>
            <ul className="space-y-2 text-sm text-white/80">
              <li>
                <button
                  onClick={() => onOpenLegal('privacy')}
                  className="hover:text-white transition-colors"
                >
                  Privacy Policy & Consent
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenLegal('terms')}
                  className="hover:text-white transition-colors"
                >
                  Terms of Use
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenLegal('privacy')}
                  className="hover:text-white transition-colors"
                >
                  Safeguarding Notice
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/70">
          <span>© 2026 SANKET — Team 91 · ServiceNow Co-Innovation Day</span>
          <span>Track 02 – Student Wellbeing Early Intervention Companion</span>
        </div>
      </div>
    </footer>
  );
};
