import React from 'react';
import {
  ArrowRight,
  Compass,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useSanketra } from '../context/SanketraContext';
import { Navbar } from '../components/Navbar';

const TEAM_MEMBERS = [
  { name: '1. Geethika', style: 'bg-[#E8F2FC] border-[#2980B9] text-[#1F4E79]' },
  { name: '2. Kruthika', style: 'bg-[#FDECEA] border-[#C0392B] text-[#962D22]' },
  { name: '3. Ananya', style: 'bg-[#FEF5E4] border-[#D97706] text-[#9A5204]' },
  { name: '4. Likith', style: 'bg-[#F4EBFA] border-[#7D3C98] text-[#5B2A70]' },
  { name: '5. Vaibhav', style: 'bg-[#E4F7F4] border-[#0D9488] text-[#096960]' },
  { name: '6. Kalaiarasi Sankaran', style: 'bg-[#E6F4EA] border-[#16A05D] text-[#117A47]' },
];

export const AboutUsView: React.FC = () => {
  const { state, setScreenMode } = useSanketra();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#263431]">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-8 py-10 space-y-8">
        {/* Intro */}
        <section className="bg-white rounded-3xl p-7 sm:p-10 border border-slate-200 border-t-4 border-t-[#1F4E79] shadow-sm space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F2FC] text-[#1F4E79] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-[#0D9488]" />
            About SANKETRA · ServiceNow Co-Innovation Day · Track 02
          </div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold text-[#1F4E79]">
            Notice Early. Listen Kindly. Connect Faster.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
            <strong className="text-[#1F4E79]">SANKETRA</strong> (Student Wellbeing Early Intervention Companion) bridges silent student struggles and disconnected campus support offices. We empower mentors with clear routine cues while keeping care 100% human-led.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            {state.loggedIn ? (
              <button
                type="button"
                onClick={() => setScreenMode('app')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1F4E79] hover:bg-[#173c5e] text-white text-sm font-semibold transition"
              >
                Back to Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setScreenMode('student-login')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D9488] hover:bg-[#0b7e73] text-white text-sm font-semibold transition"
                >
                  Student Login
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setScreenMode('mentor-login')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1F4E79] hover:bg-[#173c5e] text-white text-sm font-semibold transition"
                >
                  Mentor Login
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </section>

        {/* Core Principles */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[
            {
              icon: Compass,
              color: 'bg-[#E8F2FC] text-[#2980B9]',
              title: 'Personal Routine, Not Peer Ranking',
              desc: 'Changes are compared only against a student’s own normal baseline—never against classmates.',
            },
            {
              icon: HeartHandshake,
              color: 'bg-[#FDECEA] text-[#C0392B]',
              title: 'Human Care, Zero AI Risk Labels',
              desc: 'No medical diagnoses or automated scoring. Mentors speak with students to understand real needs.',
            },
            {
              icon: UserCheck,
              color: 'bg-[#E4F7F4] text-[#0D9488]',
              title: 'Joined-Up Campus Referrals',
              desc: 'Connects students across Academic Support, Financial Aid, Counselling & Wellbeing, and Student Welfare.',
            },
            {
              icon: ShieldCheck,
              color: 'bg-[#E6F4EA] text-[#16A05D]',
              title: 'Consent-First Transparency',
              desc: 'Students control what check-in details are shared and can ask for help even when attendance looks steady.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-2"
              >
                <div className={`w-10 h-10 rounded-xl ${item.color} flex items-center justify-center`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-heading font-semibold text-base text-[#1F4E79]">
                  {item.title}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </section>

        {/* Team 91 Pills matching Slide 1 */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#1F4E79]" />
            <h2 className="font-heading text-xl font-bold text-[#1F4E79]">
              Team 91 — Builders of SANKETRA
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {TEAM_MEMBERS.map((m) => (
              <div
                key={m.name}
                className={`px-4 py-3 rounded-2xl border text-sm font-semibold ${m.style}`}
              >
                {m.name}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
