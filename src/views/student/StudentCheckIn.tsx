import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CloudRain,
  Coffee,
  Coins,
  Frown,
  HeartHandshake,
  Lock,
  Meh,
  Send,
  Smile,
  Sparkles,
  Users,
} from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';
import { SUPPORT_SERVICES } from '../../data/seedData';
import {
  ContactPreference,
  MoodOption,
  SupportConcern,
  SupportDepartment,
  SupportRequest,
} from '../../types/sanketra';

const MOODS: Array<{
  value: MoodOption;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeStyle: string;
  idleIcon: string;
}> = [
  { value: 'Great', label: 'Great', icon: Sparkles, activeStyle: 'bg-[#16A05D] border-[#16A05D] text-white', idleIcon: 'text-[#16A05D]' },
  { value: 'Good', label: 'Good', icon: Smile, activeStyle: 'bg-[#0D9488] border-[#0D9488] text-white', idleIcon: 'text-[#0D9488]' },
  { value: 'Okay', label: 'Okay', icon: Meh, activeStyle: 'bg-[#2980B9] border-[#2980B9] text-white', idleIcon: 'text-[#2980B9]' },
  { value: 'Stressed', label: 'Stressed', icon: Coffee, activeStyle: 'bg-[#D97706] border-[#D97706] text-white', idleIcon: 'text-[#D97706]' },
  { value: 'Overwhelmed', label: 'Overwhelmed', icon: CloudRain, activeStyle: 'bg-[#C0392B] border-[#C0392B] text-white', idleIcon: 'text-[#C0392B]' },
];

const CONCERNS: SupportConcern[] = [
  'Academic pressure',
  'Financial concerns',
  'Personal challenges',
  'Social or relationship concerns',
  'Time management',
  'Other',
];

const CONTACT_OPTS: ContactPreference[] = [
  'Yes, please.',
  'Not right now.',
  'I would like more information.',
];

const SERVICE_META: Record<SupportDepartment, { icon: React.ComponentType<{ className?: string }>; color: string }> = {
  'Academic Support': { icon: BookOpen, color: 'bg-[#E8F2FC] text-[#2980B9]' },
  'Financial Aid': { icon: Coins, color: 'bg-[#FEF5E4] text-[#D97706]' },
  'Counselling & Wellbeing': { icon: HeartHandshake, color: 'bg-[#F4EBFA] text-[#7D3C98]' },
  'Student Welfare': { icon: Users, color: 'bg-[#E4F7F4] text-[#0D9488]' },
};

export const StudentCheckIn: React.FC<{ initialTab?: 'checkin' | 'request' | 'services' }> = ({
  initialTab = 'checkin',
}) => {
  const {
    activeStudent,
    preselectedSupportCategory,
    setPreselectedSupportCategory,
    submitCheckIn,
    submitSupportRequest,
    setStudentNav,
    setActiveRole,
  } = useSanketra();

  const [tab, setTab] = useState<'checkin' | 'request' | 'services'>(initialTab);
  const [mood, setMood] = useState<MoodOption | null>(null);
  const [concerns, setConcerns] = useState<SupportConcern[]>([]);
  const [note, setNote] = useState('');
  const [contactPref, setContactPref] = useState<ContactPreference>('Yes, please.');
  const [error, setError] = useState<string | null>(null);
  const [checkInDone, setCheckInDone] = useState<{
    confirmationId: string;
    mentorNotified: boolean;
    mood: MoodOption;
  } | null>(null);

  const [category, setCategory] = useState<SupportDepartment>('Academic Support');
  const [reqDesc, setReqDesc] = useState('');
  const [reqMethod, setReqMethod] = useState<
    'Campus Video / In-person' | 'University Email' | 'Phone Call'
  >('Campus Video / In-person');
  const [reqTime, setReqTime] = useState('Morning (10:00 AM – 12:00 PM)');
  const [shareWithMentor, setShareWithMentor] = useState(true);
  const [reqDone, setReqDone] = useState<SupportRequest | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (preselectedSupportCategory) {
      setCategory(preselectedSupportCategory);
      setPreselectedSupportCategory(null);
      setTab('request');
    }
  }, [preselectedSupportCategory, setPreselectedSupportCategory]);

  const handleCheckInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mood) {
      setError('Please pick how you feel today first.');
      return;
    }
    setError(null);
    const res = submitCheckIn({ mood, concerns, note, contactPreference: contactPref });
    setCheckInDone({ ...res, mood });
    setNote('');
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitSupportRequest({
      category,
      description: reqDesc,
      preferredMethod: reqMethod,
      preferredTime: reqTime,
      shareWithMentor,
    });
    setReqDone(res);
    setReqDesc('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#1F4E79]">Check-in & Help</h1>
          <p className="text-sm text-slate-500">
            Share how you feel, ask for support directly, or browse campus teams.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-white border border-slate-200 shadow-sm self-start">
          {[
            { id: 'checkin', label: 'Mood Check-in' },
            { id: 'request', label: 'Ask Directly' },
            { id: 'services', label: 'Campus Services' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                tab === item.id
                  ? 'bg-[#1F4E79] text-white'
                  : 'text-slate-600 hover:text-[#1F4E79]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'checkin' && (
        <div className="space-y-5">
          {checkInDone && (
            <div className="bg-[#E6F4EA] border border-[#16A05D] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#16A05D] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-heading font-bold text-[#1F4E79]">
                    Check-in Saved ({checkInDone.mood})
                  </h2>
                  <p className="text-sm text-slate-700">
                    {checkInDone.mentorNotified
                      ? `${activeStudent.mentorName} has been gently notified (Ref: ${checkInDone.confirmationId}).`
                      : 'Saved privately to your history.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setStudentNav('journey')}
                  className="px-4 py-2 rounded-xl bg-white text-[#1F4E79] text-xs font-semibold border border-[#BBD6F2]"
                >
                  View Progress
                </button>
                <button
                  type="button"
                  onClick={() => setActiveRole('mentor')}
                  className="px-4 py-2 rounded-xl bg-[#1F4E79] text-white text-xs font-semibold"
                >
                  Switch to Mentor View →
                </button>
              </div>
            </div>
          )}

          <form
            onSubmit={handleCheckInSubmit}
            className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6"
          >
            <div className="space-y-3">
              <label className="block font-heading text-base font-semibold text-[#1F4E79]">
                1. How are you feeling today?
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {MOODS.map((m) => {
                  const Icon = m.icon;
                  const active = mood === m.value;
                  return (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => {
                        setMood(m.value);
                        setError(null);
                      }}
                      className={`p-4 rounded-2xl border-2 flex flex-col items-center gap-1.5 transition ${
                        active
                          ? m.activeStyle
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#2980B9]'
                      }`}
                    >
                      <Icon className={`w-6 h-6 ${active ? 'text-white' : m.idleIcon}`} />
                      <span className="text-sm font-semibold">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <label className="block font-heading text-base font-semibold text-[#1F4E79]">
                2. What is making things tough right now?{' '}
                <span className="text-xs font-normal text-slate-500">(Optional)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {CONCERNS.map((item) => {
                  const active = concerns.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        setConcerns((prev) =>
                          prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
                        )
                      }
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium border transition ${
                        active
                          ? 'bg-[#F4EBFA] text-[#7D3C98] border-[#7D3C98] font-semibold'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="simple-note" className="block font-heading text-base font-semibold text-[#1F4E79]">
                3. Anything you want {activeStudent.mentorName} to know?{' '}
                <span className="text-xs font-normal text-slate-500">(Optional)</span>
              </label>
              <textarea
                id="simple-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="For example: I have been struggling to balance coursework and personal duties."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:bg-white"
              />
            </div>

            <div className="space-y-2.5">
              <label className="block font-heading text-base font-semibold text-[#1F4E79]">
                4. Would you like someone to reach out?
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {CONTACT_OPTS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setContactPref(opt)}
                    className={`px-4 py-3 rounded-xl border text-sm font-medium text-left transition ${
                      contactPref === opt
                        ? 'bg-[#E8F2FC] border-[#1F4E79] text-[#1F4E79] font-semibold'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#E8F2FC] p-3.5 flex items-center gap-2.5 text-xs text-[#1F4E79]">
              <Lock className="w-4 h-4 shrink-0" />
              <span>
                No scores or medical labels. You control sharing anytime under Privacy.
              </span>
            </div>

            {error && (
              <div className="rounded-xl bg-[#FDECEA] px-4 py-2.5 text-sm text-[#C0392B] flex items-center gap-2">
                <Frown className="w-4 h-4" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0b7e73] text-white font-heading font-semibold text-sm shadow-sm transition"
              >
                SUBMIT CHECK-IN
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'request' && (
        <div className="space-y-5">
          {reqDone && (
            <div className="bg-[#E6F4EA] border border-[#16A05D] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#16A05D] shrink-0" />
                <div>
                  <p className="font-heading font-bold text-[#1F4E79]">
                    Request Confirmed (#{reqDone.confirmationCode})
                  </p>
                  <p className="text-sm text-slate-700">
                    Sent for {reqDone.category}. Track updates anytime in Support Progress.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStudentNav('journey')}
                className="px-4 py-2 rounded-xl bg-[#1F4E79] text-white text-xs font-semibold shrink-0"
              >
                View Support Progress →
              </button>
            </div>
          )}

          <form
            onSubmit={handleRequestSubmit}
            className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5"
          >
            <div className="space-y-2">
              <label className="block font-heading text-sm font-semibold text-[#1F4E79]">
                Which team do you need help from?
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SUPPORT_SERVICES.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => setCategory(svc.id)}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      category === svc.id
                        ? 'bg-[#1F4E79] text-white border-[#1F4E79]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#2980B9]'
                    }`}
                  >
                    <p className="font-semibold text-sm">{svc.title}</p>
                    <p className={`text-xs mt-0.5 ${category === svc.id ? 'text-blue-100' : 'text-slate-500'}`}>
                      {svc.shortDesc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="direct-desc" className="block font-heading text-sm font-semibold text-[#1F4E79]">
                Briefly tell us what would help (Optional)
              </label>
              <textarea
                id="direct-desc"
                rows={3}
                value={reqDesc}
                onChange={(e) => setReqDesc(e.target.value)}
                placeholder="Write a quick note..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1 text-xs font-semibold text-[#1F4E79]">
                <span>Preferred Way to Talk</span>
                <select
                  value={reqMethod}
                  onChange={(e) => setReqMethod(e.target.value as typeof reqMethod)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-700"
                >
                  <option value="Campus Video / In-person">Campus Video / In-person</option>
                  <option value="University Email">University Email</option>
                  <option value="Phone Call">Phone Call</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-semibold text-[#1F4E79]">
                <span>Best Time</span>
                <select
                  value={reqTime}
                  onChange={(e) => setReqTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-normal text-slate-700"
                >
                  <option>Morning (10:00 AM – 12:00 PM)</option>
                  <option>Afternoon (2:00 PM – 4:00 PM)</option>
                  <option>Flexible / Any time</option>
                </select>
              </label>
            </div>

            <label className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700">
              <input
                type="checkbox"
                checked={shareWithMentor}
                onChange={(e) => setShareWithMentor(e.target.checked)}
                className="w-4 h-4 accent-[#1F4E79]"
              />
              <span>Notify my mentor ({activeStudent.mentorName}) so they can help connect me</span>
            </label>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1F4E79] hover:bg-[#173c5e] text-white font-semibold text-sm transition"
              >
                <Send className="w-4 h-4" />
                Submit Help Request
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'services' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SUPPORT_SERVICES.map((svc) => {
            const meta = SERVICE_META[svc.id];
            const Icon = meta.icon;
            return (
              <div
                key={svc.id}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2.5">
                  <div className={`w-11 h-11 rounded-xl ${meta.color} flex items-center justify-center`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-heading text-lg font-bold text-[#1F4E79]">{svc.title}</h2>
                  <p className="text-sm text-slate-600">{svc.shortDesc}</p>
                  <p className="text-xs text-slate-500">
                    {svc.contactPerson} · {svc.officeHours}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCategory(svc.id);
                    setTab('request');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl bg-[#E8F2FC] hover:bg-[#d6e7fa] text-[#1F4E79] font-semibold text-sm transition"
                >
                  Request Support <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
