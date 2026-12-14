import React, { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, Send } from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';
import { SupportDepartment, SupportRequest } from '../../types/sanketra';
import { StatusBadge } from '../../components/StatusBadge';

const CATEGORIES: SupportDepartment[] = [
  'Academic Support',
  'Financial Aid',
  'Counselling & Wellbeing',
  'Student Welfare',
];

const METHODS: Array<'Campus Video / In-person' | 'University Email' | 'Phone Call'> = [
  'Campus Video / In-person',
  'University Email',
  'Phone Call',
];

const TIMES = [
  'Morning (10:00 AM – 12:00 PM)',
  'Afternoon (2:00 PM – 4:00 PM)',
  'Late Afternoon (4:00 PM – 5:30 PM)',
  'Flexible / Any time',
];

export const StudentSupportRequest: React.FC = () => {
  const {
    state,
    activeStudent,
    preselectedSupportCategory,
    setPreselectedSupportCategory,
    submitSupportRequest,
    setStudentNav,
    setActiveRole,
  } = useSanketra();

  const [category, setCategory] = useState<SupportDepartment>(
    preselectedSupportCategory ?? 'Academic Support'
  );
  const [description, setDescription] = useState('');
  const [preferredMethod, setPreferredMethod] = useState<
    'Campus Video / In-person' | 'University Email' | 'Phone Call'
  >('Campus Video / In-person');
  const [preferredTime, setPreferredTime] = useState(TIMES[0]);
  const [shareWithMentor, setShareWithMentor] = useState(true);
  const [confirmed, setConfirmed] = useState<SupportRequest | null>(null);

  useEffect(() => {
    if (preselectedSupportCategory) {
      setCategory(preselectedSupportCategory);
      setPreselectedSupportCategory(null);
    }
  }, [preselectedSupportCategory, setPreselectedSupportCategory]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = submitSupportRequest({
      category,
      description,
      preferredMethod,
      preferredTime,
      shareWithMentor,
    });
    setConfirmed(created);
    setDescription('');
  };

  const myRequests = state.supportRequests.filter((r) => r.studentId === activeStudent.id);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#153F3B]">
          Request Support Directly
        </h1>
        <p className="text-sm text-[#718078] mt-1">
          Reach out for help anytime without completing a mood check-in first. Even when engagement is steady, your voice routes immediately.
        </p>
      </div>

      {confirmed && (
        <div className="bg-[#DCEBE0] border border-[#7AA383] rounded-2xl p-5 space-y-3 shadow-card">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-[#153F3B] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h2 className="font-heading font-bold text-[#153F3B]">
                Support Request Confirmed · Ref #{confirmed.confirmationCode}
              </h2>
              <p className="text-sm text-[#263431]">
                Your request for <strong>{confirmed.category}</strong> is logged.
                {confirmed.shareWithMentor
                  ? ` ${activeStudent.mentorName}'s Mentor Dashboard pending queue has been updated.`
                  : ' Submitted directly to support queue without mentor check-in visibility.'}
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setStudentNav('journey')}
                  className="px-4 py-2 rounded-xl bg-[#153F3B] text-white text-xs sm:text-sm font-semibold hover:bg-[#1F5650] transition"
                >
                  Track in My Support Journey
                </button>
                <button
                  type="button"
                  onClick={() => setActiveRole('mentor')}
                  className="px-4 py-2 rounded-xl bg-white text-[#153F3B] border border-[#153F3B]/20 text-xs sm:text-sm font-semibold hover:bg-[#EFF6F1] transition"
                >
                  Demo: View in Mentor Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl p-5 sm:p-7 border border-[#DCEBE0] shadow-card space-y-5"
      >
        <div className="space-y-2">
          <label className="block font-heading text-sm font-semibold text-[#153F3B]">
            Support Category
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-4 py-3 rounded-xl border text-left text-sm font-medium transition ${
                  category === cat
                    ? 'bg-[#153F3B] text-white border-[#153F3B] shadow-sm'
                    : 'bg-[#F7F5EF]/60 text-[#263431] border-[#DCEBE0] hover:border-[#A9C5AE]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="req-desc"
            className="block font-heading text-sm font-semibold text-[#153F3B]"
          >
            Tell us briefly what would help <span className="font-normal text-[#718078]">(Optional)</span>
          </label>
          <textarea
            id="req-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share any context you are comfortable sharing..."
            className="w-full rounded-2xl border border-[#DCEBE0] bg-[#F7F5EF]/50 px-4 py-3 text-sm text-[#263431] focus:outline-none focus:ring-2 focus:ring-[#A9C5AE] focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label
              htmlFor="contact-method"
              className="block font-heading text-sm font-semibold text-[#153F3B]"
            >
              Preferred Contact Method
            </label>
            <select
              id="contact-method"
              value={preferredMethod}
              onChange={(e) => setPreferredMethod(e.target.value as typeof preferredMethod)}
              className="w-full rounded-xl border border-[#DCEBE0] bg-[#F7F5EF]/60 px-3.5 py-2.5 text-sm text-[#263431] focus:outline-none focus:ring-2 focus:ring-[#A9C5AE]"
            >
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="contact-time"
              className="block font-heading text-sm font-semibold text-[#153F3B]"
            >
              Preferred Contact Time
            </label>
            <select
              id="contact-time"
              value={preferredTime}
              onChange={(e) => setPreferredTime(e.target.value)}
              className="w-full rounded-xl border border-[#DCEBE0] bg-[#F7F5EF]/60 px-3.5 py-2.5 text-sm text-[#263431] focus:outline-none focus:ring-2 focus:ring-[#A9C5AE]"
            >
              {TIMES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="flex items-start gap-3 p-4 rounded-2xl bg-[#EFF6F1] border border-[#DCEBE0] cursor-pointer">
          <input
            type="checkbox"
            checked={shareWithMentor}
            onChange={(e) => setShareWithMentor(e.target.checked)}
            className="mt-1 w-4 h-4 accent-[#153F3B]"
          />
          <span className="text-xs sm:text-sm text-[#263431]">
            <strong>Permission to notify my assigned mentor ({activeStudent.mentorName}):</strong> Allow {activeStudent.mentorName} to review this request and guide my referral.
          </span>
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#153F3B] hover:bg-[#1F5650] text-white font-heading font-semibold text-sm shadow-sm transition"
          >
            <Send className="w-4 h-4" />
            Submit Support Request
          </button>
        </div>
      </form>

      {/* Support Request History */}
      <section className="bg-white rounded-2xl p-5 sm:p-6 border border-[#DCEBE0] shadow-card space-y-3">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-[#153F3B]" />
          <h2 className="font-heading text-base font-semibold text-[#153F3B]">
            Your Support Request History ({myRequests.length})
          </h2>
        </div>

        {myRequests.length === 0 ? (
          <p className="text-sm text-[#718078]">
            You haven’t submitted a direct support request yet.
          </p>
        ) : (
          <div className="space-y-3">
            {myRequests.map((req) => (
              <div
                key={req.id}
                className="p-4 rounded-2xl bg-[#F7F5EF] border border-[#DCEBE0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#153F3B] bg-[#DCEBE0] px-2.5 py-0.5 rounded-full">
                      #{req.confirmationCode}
                    </span>
                    <span className="font-semibold text-sm text-[#153F3B]">{req.category}</span>
                    <span className="text-xs text-[#718078]">· {req.createdAt}</span>
                  </div>
                  <p className="text-sm text-[#263431]">{req.description}</p>
                  <p className="text-xs text-[#718078]">
                    {req.preferredMethod} · {req.preferredTime}
                  </p>
                </div>
                <StatusBadge status={req.status} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
