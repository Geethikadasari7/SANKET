import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Mail,
  MessageSquareHeart,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { PublicNavbar, PublicRoute } from '../components/PublicNavbar';
import { ServiceNowWordmark } from '../components/ServiceNowMark';
import { SiteFooter } from '../components/SiteFooter';
import { SupabaseSetupBanner } from '../components/SupabaseSetupBanner';
import { submitContactMessage } from '../services/saathiApi';

interface ContactPageProps {
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
  onOpenLegal: (tab: 'privacy' | 'terms') => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({ onNavigate, onOpenLegal }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (statusMessage?.type !== 'success') return;
    const timer = window.setTimeout(() => setStatusMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [statusMessage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setStatusMessage({
        type: 'error',
        text: 'Please complete all fields before submitting your message.',
      });
      return;
    }

    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, subject, message });
      setStatusMessage({
        type: 'success',
        text: 'Thank you for contacting us! Team 91 will reach out to you.',
      });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to send your message right now. Please try again shortly.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-slate-800">
      <SupabaseSetupBanner />
      <PublicNavbar currentRoute="contact" onNavigate={onNavigate} />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 w-full space-y-10">
        {/* Page Header */}
        <div className="text-center max-w-2xl mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DFF4EA] text-[#117A72] text-xs font-bold uppercase tracking-wider">
            <Mail className="w-3.5 h-3.5" />
            Contact Us
          </span>
          <h1 className="mt-3 font-heading text-3xl sm:text-4xl font-bold text-[#204F78]">
            Start a Conversation with Team 91
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-slate-600">
            Have questions about campus pilot onboarding, mentor workflows, or our ServiceNow Co-Innovation Day prototype? Send us a note below.
          </p>
        </div>

        <section className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Info Cards */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="bg-gradient-to-br from-[#032D42] to-[#0A4561] border-t-4 border-[#62D84E] p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <ServiceNowWordmark size="sm" />
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#62D84E]/45 text-[11px] font-bold text-[#E6F4EE]">
                    <span className="w-2 h-2 rounded-full bg-[#62D84E]" />
                    Track 02 · Team 91
                  </span>
                </div>
                <div className="text-white pt-1 border-t border-white/10">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#62D84E]">
                    Team 91 · Track 02 Prototype
                  </div>
                  <div className="text-sm font-semibold mt-0.5">
                    ServiceNow Co-Innovation Day 2026
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#E8F2FC] text-[#2879B5] flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-[#204F78]">Campus Pilot Inquiries</div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Explore how SANKETRA integrates smoothly with university student advising and mentor teams.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#DFF4EA] text-[#159A91] flex items-center justify-center shrink-0">
                    <MessageSquareHeart className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-[#204F78]">Feedback & Collaboration</div>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Share ideas on student check-ins, privacy controls, or accessibility improvements.
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#159A91] shrink-0 mt-0.5" />
                  <span>
                    Contact details are used solely to respond to your inquiry. Read our{' '}
                    <button
                      onClick={() => onOpenLegal('privacy')}
                      className="text-[#2879B5] underline font-semibold"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form Card */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-9 space-y-5"
          >
            <div>
              <h2 className="font-heading text-xl font-bold text-[#204F78]">Send a Message</h2>
              <p className="text-xs text-slate-500 mt-1">
                We’d love to hear from educators, students, and evaluators.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@university.edu"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Subject *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Pilot inquiry, mentor feedback, or general question"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Message *
              </label>
              <textarea
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message here..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
              />
            </div>

            {statusMessage && (
              <div
                className={`p-3.5 rounded-xl text-sm flex items-start gap-2.5 ${
                  statusMessage.type === 'success'
                    ? 'bg-[#DFF4EA] text-[#117A72] border border-[#A5DEC4]'
                    : 'bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]'
                }`}
              >
                {statusMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{statusMessage.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-7 py-3 rounded-xl bg-[#159A91] hover:bg-[#118078] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </section>
      </main>

      <SiteFooter onNavigate={onNavigate} onOpenLegal={onOpenLegal} />
    </div>
  );
};
