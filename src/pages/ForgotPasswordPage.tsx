import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Mail,
  ShieldAlert,
} from 'lucide-react';
import { PublicNavbar, PublicRoute } from '../components/PublicNavbar';
import { SupabaseSetupBanner } from '../components/SupabaseSetupBanner';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface ForgotPasswordPageProps {
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
}

export const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({ onNavigate }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!isSupabaseConfigured || !supabase) {
      setFeedback({
        type: 'error',
        text: 'Supabase is not configured. Password recovery emails require a live Supabase project.',
      });
      return;
    }
    if (!email.trim()) {
      setFeedback({ type: 'error', text: 'Please enter your registered email address.' });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      setFeedback({
        type: 'success',
        text: 'Password recovery email sent via Supabase Auth. Check your inbox and open the recovery link to set a new password.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send recovery email.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-slate-800">
      <SupabaseSetupBanner />
      <PublicNavbar currentRoute="forgot-password" onNavigate={onNavigate} />

      <main className="relative flex-1 flex items-center justify-center p-4 sm:p-8 overflow-hidden">
        <img
          src="/images/hero-advisor-courtyard.jpg"
          alt="University campus courtyard"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#F7F9FC]/75 via-[#E8F2FC]/65 to-[#DFF4EA]/75 backdrop-blur-[1px]" />

        <div className="relative z-10 bg-white/95 backdrop-blur-xl rounded-3xl border border-[#204F78]/15 shadow-2xl max-w-md w-full p-6 sm:p-8 space-y-5">
          <div>
            <div className="w-11 h-11 rounded-xl bg-[#E8F2FC] text-[#2879B5] flex items-center justify-center mb-4">
              <KeyRound className="w-5 h-5" />
            </div>
            <h1 className="font-heading text-2xl font-bold text-[#204F78]">Forgot Password</h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Recover your SANKETRA Student or Mentor account securely using your registered email.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#E8F2FC] border border-[#C3DCF4] text-xs text-[#204F78] flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#2879B5]" />
            <span>
              Supabase Auth will send a verified recovery link to your inbox. Opening that link brings you directly to the password update screen.
            </span>
          </div>

          {feedback && (
            <div
              className={`p-3.5 rounded-xl text-sm flex items-start gap-2.5 ${
                feedback.type === 'success'
                  ? 'bg-[#DFF4EA] text-[#117A72] border border-[#A5DEC4]'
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Registered Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#2879B5] hover:bg-[#20669a] disabled:opacity-60 text-white font-semibold text-sm transition-colors"
            >
              {loading ? 'Sending recovery email...' : 'Send Password Recovery Email'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => onNavigate('auth-student')}
            className="w-full py-2 text-xs font-semibold text-slate-600 hover:text-[#204F78] flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Sign In
          </button>
        </div>
      </main>
    </div>
  );
};
