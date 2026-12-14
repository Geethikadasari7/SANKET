import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BellRing,
  Building2,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  HeartHandshake,
  Lock,
  MessageSquareHeart,
  ShieldCheck,
  TrendingUp,
  User,
  Users,
  Workflow,
} from 'lucide-react';
import { PublicNavbar, PublicRoute } from '../components/PublicNavbar';
import { SiteFooter } from '../components/SiteFooter';
import { SupabaseSetupBanner } from '../components/SupabaseSetupBanner';

const HERO_SLIDES = [
  {
    url: '/images/hero-mentor-college.jpg',
    caption: 'Mentors talking openly with students across college campuses',
  },
  {
    url: '/images/hero-1-early-signal.jpg',
    caption: 'Noticing quiet academic stress before challenges escalate',
  },
  {
    url: '/images/hero-4-campus-belonging.jpg',
    caption: 'Friends talking and building supportive campus belonging',
  },
  {
    url: '/images/hero-students-graduating.jpg',
    caption: 'Supporting every student’s path all the way to graduation day',
  },
  {
    url: '/images/hero-2-silent-signal.jpg',
    caption: 'Silent Signal — private, judgement-free student check-ins on campus',
  },
];

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Notice changes',
    desc: 'Detect meaningful shifts against a student’s personal engagement baseline using clear, explainable rules.',
    icon: Activity,
    image: '/images/process-1-notice.jpg',
    badgeClass: 'bg-[#E8F2FC] text-[#2879B5]',
  },
  {
    step: '02',
    title: 'Listen to students',
    desc: 'Provide a calm, voluntary Silent Signal check-in so students share feelings and support preferences.',
    icon: MessageSquareHeart,
    image: '/images/process-2-listen.jpg',
    badgeClass: 'bg-[#F0E8F8] text-[#204F78]',
  },
  {
    step: '03',
    title: 'Connect with mentors',
    desc: 'Deliver real-time, explainable alerts to assigned mentors—never raw private journal entries.',
    icon: BellRing,
    image: '/images/process-3-connect.jpg',
    badgeClass: 'bg-[#DFF4EA] text-[#159A91]',
  },
  {
    step: '04',
    title: 'Follow up',
    desc: 'Coordinate referrals to campus offices, schedule appointments, and track every step to resolution.',
    icon: Workflow,
    image: '/images/process-4-followup.jpg',
    badgeClass: 'bg-[#E8F2FC] text-[#204F78]',
  },
];

interface LandingPageProps {
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
  onOpenLegal: (tab: 'privacy' | 'terms') => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate, onOpenLegal }) => {
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [slideIdx]);

  const prevSlide = () => {
    setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const nextSlide = () => {
    setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-slate-800">
      <SupabaseSetupBanner />
      <PublicNavbar currentRoute="home" onNavigate={onNavigate} transparent />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden min-h-[580px] sm:min-h-[640px] flex items-center bg-[#183B5B] text-white">
        <div className="absolute inset-0">
          <AnimatePresence initial={false} mode="sync">
            <motion.img
              key={HERO_SLIDES[slideIdx].url}
              src={HERO_SLIDES[slideIdx].url}
              alt={HERO_SLIDES[slideIdx].caption}
              initial={{ opacity: 0, scale: 1.04 }}
              animate={{ opacity: 0.92, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: 'easeInOut' }}
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F2A44]/95 via-[#173B5E]/75 to-[#204F78]/15" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F2A44]/65 via-transparent to-transparent" />
        </div>

        {/* Left & Right Manual Slide Arrows */}
        <button
          type="button"
          onClick={prevSlide}
          aria-label="Previous background image"
          className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/20 hover:bg-white/35 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shadow-lg transition-all"
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <button
          type="button"
          onClick={nextSlide}
          aria-label="Next background image"
          className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/20 hover:bg-white/35 backdrop-blur-md border border-white/30 text-white flex items-center justify-center shadow-lg transition-all"
        >
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <div className="relative z-10 max-w-7xl mx-auto px-14 sm:px-20 lg:px-24 py-20 w-full">
          <div className="max-w-2xl">
            <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] drop-shadow-[0_2px_12px_rgba(0,0,0,0.35)]">
              Every Student Deserves to Be Heard.
            </h1>

            <p className="mt-5 text-lg sm:text-xl text-white leading-relaxed font-normal drop-shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
              Notice the changes. Understand the signals. Connect students with the support they deserve.
            </p>

            <p className="mt-4 text-sm sm:text-base text-[#E6F8F0] border-l-2 border-[#159A91] pl-4 py-0.5 drop-shadow-[0_1px_6px_rgba(0,0,0,0.3)]">
              “We don’t score students. We notice changes, listen to their voices and connect them with people who care.”
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                onClick={() => onNavigate('register')}
                className="px-6 py-3.5 rounded-xl bg-[#159A91] hover:bg-[#12837b] text-white font-semibold text-sm sm:text-base shadow-lg shadow-[#159A91]/25 transition-all flex items-center gap-2"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => scrollTo('care-journey')}
                className="px-6 py-3.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-sm sm:text-base backdrop-blur-sm transition-all"
              >
                Explore Care Journey
              </button>
            </div>

            {/* Sleek Hero Bottom Slide Bar */}
            <div className="mt-10 inline-flex flex-wrap items-center gap-3 px-4 py-2 rounded-full bg-[#0F2A42]/60 backdrop-blur-md border border-white/20 shadow-lg">
              <div className="flex items-center gap-1.5">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.url}
                    onClick={() => setSlideIdx(idx)}
                    aria-label={`View campus slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === slideIdx ? 'w-7 bg-[#DFF4EA]' : 'w-2 bg-white/40 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>
              <span className="h-3.5 w-px bg-white/25 hidden sm:inline-block" />
              <span className="text-xs font-medium text-white/95 hidden sm:inline">
                {HERO_SLIDES[slideIdx].caption}
              </span>
              <span className="text-[11px] font-semibold text-[#DFF4EA] pl-1">
                0{slideIdx + 1} / 0{HERO_SLIDES.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* A. WHY THIS MATTERS */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DFF4EA] text-[#117A72] text-xs font-bold uppercase tracking-wider">
              Why This Matters
            </span>
            <h2 className="mt-3 font-heading text-3xl sm:text-4xl font-bold text-[#204F78]">
              Silent struggles often go unnoticed until crisis
            </h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Universities offer counselling and academic aid, yet engagement shifts sit across siloed departments while students wait weeks without clarity.
            </p>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              stat: '40%',
              label: 'Rise in referrals',
              desc: 'Growing student demand stretches university support offices thin.',
              borderTop: 'border-t-4 border-t-[#204F78]',
              iconBg: 'bg-[#F0E8F8] text-[#204F78]',
              icon: TrendingUp,
            },
            {
              stat: '12',
              label: 'Siloed departments',
              desc: 'Academic, financial, hostel, and wellbeing offices work in isolation.',
              borderTop: 'border-t-4 border-t-[#2879B5]',
              iconBg: 'bg-[#E8F2FC] text-[#2879B5]',
              icon: Building2,
            },
            {
              stat: '3 Weeks',
              label: 'Average first wait',
              desc: 'Students seeking guidance face delays before reaching the right person.',
              borderTop: 'border-t-4 border-t-[#159A91]',
              iconBg: 'bg-[#DFF4EA] text-[#159A91]',
              icon: Clock,
            },
            {
              stat: 'Early Shift',
              label: 'Missed signals',
              desc: 'Quiet attendance dips and skipped mentoring go unnoticed without context.',
              borderTop: 'border-t-4 border-t-[#204F78]',
              iconBg: 'bg-[#E8F2FC] text-[#204F78]',
              icon: Eye,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className={`bg-white ${item.borderTop} rounded-2xl p-6 border border-slate-200/90 shadow-sm hover:shadow-md transition-all`}
              >
                <div className="flex items-center justify-between">
                  <div className="font-heading text-3xl font-bold text-[#204F78]">{item.stat}</div>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.iconBg}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-3 font-semibold text-[#204F78]">{item.label}</div>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* B. CARE JOURNEY (Visual Image + 4-Step Flow) */}
      <section
        id="care-journey"
        className="py-16 sm:py-20 bg-white border-y border-slate-200/80 w-full"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F2FC] text-[#2879B5] text-xs font-bold uppercase tracking-wider">
              The Care Journey
            </span>
            <h2 className="mt-3 font-heading text-3xl sm:text-4xl font-bold text-[#204F78]">
              How Early Support Flows
            </h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Four connected steps turn quiet early changes into timely care. Every student is compared only against their own normal routine—never against peers, with zero clinical scores or automated labels.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PROCESS_STEPS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.step}
                  className="group bg-[#F7F9FC] rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm hover:shadow-lg transition-all flex flex-col"
                >
                  <div className="relative h-40 overflow-hidden bg-[#204F78]">
                    <img
                      src={card.image}
                      alt={card.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#204F78]/70 via-transparent to-transparent" />
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/90 text-[#204F78] font-heading text-xs font-bold shadow-sm">
                      Step {card.step}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${card.badgeClass}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="mt-4 font-heading font-bold text-lg text-[#204F78]">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Rahul's 6-Step Real-World Story (Matching PPT User Journey) */}
          <div className="mt-12 bg-gradient-to-br from-[#F7F9FC] via-white to-[#E8F2FC]/70 rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200/80">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#204F78] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F0E8F8] text-[#204F78] text-[11px] font-bold uppercase tracking-wider">
                    Example User Journey · Rahul Sharma
                  </span>
                  <h3 className="mt-1 font-heading text-xl sm:text-2xl font-bold text-[#204F78]">
                    How SANKETRA Supports Rahul Early
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="self-start md:self-center inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#159A91] hover:bg-[#118078] text-white text-xs font-semibold shadow-sm transition-colors"
              >
                Try Rahul’s Workflow Live
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
              {[
                {
                  num: '01',
                  title: 'Drop Noticed',
                  p1: 'Attendance drops',
                  p2: 'Mentoring drops',
                  color: 'border-t-4 border-t-[#2879B5] bg-[#E8F2FC]/45',
                  badge: 'bg-[#2879B5] text-white',
                },
                {
                  num: '02',
                  title: 'Self Check-in',
                  p1: 'Simple mobile form',
                  p2: 'Feels overwhelmed',
                  color: 'border-t-4 border-t-[#D97706] bg-[#FEF6E6]/55',
                  badge: 'bg-[#D97706] text-white',
                },
                {
                  num: '03',
                  title: 'Mentor Alert',
                  p1: 'Clear reason shown',
                  p2: 'Sent to Priya Menon',
                  color: 'border-t-4 border-t-[#E11D48] bg-rose-50/60',
                  badge: 'bg-[#E11D48] text-white',
                },
                {
                  num: '04',
                  title: 'Mentor Talk',
                  p1: '1-on-1 conversation',
                  p2: 'Finds real concern',
                  color: 'border-t-4 border-t-[#7C5CBF] bg-[#F0E8F8]/55',
                  badge: 'bg-[#7C5CBF] text-white',
                },
                {
                  num: '05',
                  title: 'Right Support',
                  p1: 'Academic · Aid',
                  p2: 'Counselling · Welfare',
                  color: 'border-t-4 border-t-[#159A91] bg-[#DFF4EA]/55',
                  badge: 'bg-[#159A91] text-white',
                },
                {
                  num: '06',
                  title: 'Follow-up',
                  p1: 'Confirmed & booked',
                  p2: 'Progress tracked',
                  color: 'border-t-4 border-t-[#059669] bg-emerald-50/60',
                  badge: 'bg-[#059669] text-white',
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className={`rounded-2xl p-4 border border-slate-200/90 ${step.color} flex flex-col gap-1.5`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${step.badge}`}>
                      {step.num}
                    </span>
                    <CalendarCheck className="w-3.5 h-3.5 text-slate-400" />
                  </div>
                  <div className="font-heading font-bold text-sm text-[#204F78] mt-1">
                    {step.title}
                  </div>
                  <div className="text-[11px] text-slate-600 leading-snug">• {step.p1}</div>
                  <div className="text-[11px] text-slate-600 leading-snug">• {step.p2}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* C. BUILT FOR TRUST & CLARITY */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid lg:grid-cols-12 gap-8 items-center mb-10">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0E8F8] text-[#204F78] text-xs font-bold uppercase tracking-wider">
              Core Capabilities
            </span>
            <h2 className="mt-3 font-heading text-3xl sm:text-4xl font-bold text-[#204F78]">
              Built for Trust, Clarity & Continuity
            </h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Consent-first wellbeing features keeping human mentors in control.
            </p>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-md relative h-44">
              <img
                src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1600&q=80"
                alt="University students studying collaboratively"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#204F78]/80 via-[#204F78]/35 to-transparent flex items-end p-5">
                <span className="text-white text-sm font-semibold">
                  Human-centered early intervention across Indian university campuses
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              title: 'Personal Baseline Intelligence',
              points: [
                'Tracks attendance, coursework & check-ins',
                'Compares only to student’s own routine',
              ],
              icon: Compass,
              tint: 'bg-[#E8F2FC] text-[#2879B5]',
            },
            {
              title: 'Explainable Alerts',
              points: [
                'Shows what shifted and when it began',
                'Suggests clear human next steps',
              ],
              icon: BellRing,
              tint: 'bg-[#F0E8F8] text-[#204F78]',
            },
            {
              title: 'Silent Signal',
              points: [
                'Judgment-free mood & support check-ins',
                'Multilingual UI & optional voice input',
              ],
              icon: HeartHandshake,
              tint: 'bg-[#DFF4EA] text-[#159A91]',
            },
            {
              title: 'Student-Controlled Privacy',
              points: [
                'Granular student consent toggles',
                'Private notes stay hidden from mentors',
              ],
              icon: Lock,
              tint: 'bg-[#E8F2FC] text-[#204F78]',
            },
            {
              title: 'Mentor Support Workflow',
              points: [
                'Guided 6-step case status tracking',
                'Campus referrals & follow-up scheduling',
              ],
              icon: ShieldCheck,
              tint: 'bg-[#DFF4EA] text-[#117A72]',
            },
            {
              title: 'Real-Time Sync Across Roles',
              points: [
                'Instant student-to-mentor data updates',
                'Live referrals & alerts without refresh',
              ],
              icon: Users,
              tint: 'bg-[#F0E8F8] text-[#204F78]',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl p-6 bg-white border border-slate-200/90 shadow-sm hover:shadow-md transition-all"
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${feat.tint}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-4 font-heading font-bold text-base text-[#204F78]">
                  {feat.title}
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-sm text-slate-600">
                  {feat.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#159A91] shrink-0" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {/* D. MEANINGFUL IMPACT */}
      <section className="py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="relative overflow-hidden rounded-3xl bg-[#204F78] text-white p-8 sm:p-12 grid lg:grid-cols-3 gap-8 items-center shadow-lg">
          <img
            src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1600&q=80"
            alt="Students supporting peers on campus"
            className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
          />
          <div className="relative z-10">
            <span className="text-xs font-bold uppercase tracking-wider text-[#DFF4EA]">
              Meaningful Impact
            </span>
            <h2 className="mt-2 font-heading text-3xl font-bold">
              Faster human connection, zero automated stigma
            </h2>
            <p className="mt-3 text-sm text-white/85 leading-relaxed">
              Designed for a university community where one warm conversation at the right week changes an entire semester.
            </p>
          </div>
          <div className="relative z-10 bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
            <div className="font-heading font-bold text-lg text-[#DFF4EA]">For Students</div>
            <p className="mt-2 text-sm text-white/90 leading-relaxed">
              A safe, private space to express needs early and watch their support journey progress clearly—instead of waiting weeks in uncertainty.
            </p>
          </div>
          <div className="relative z-10 bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20">
            <div className="font-heading font-bold text-lg text-[#DFF4EA]">For Mentors & Campuses</div>
            <p className="mt-2 text-sm text-white/90 leading-relaxed">
              Actionable, explainable context and joined-up campus office referrals without turning educators into clinicians.
            </p>
          </div>
        </div>
      </section>

      {/* E. POLISHED MINIMAL CALL-TO-ACTION */}
      <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#204F78] via-[#256696] to-[#159A91] text-white px-6 py-8 sm:px-12 sm:py-10 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-6">
          <img
            src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1600&q=80"
            alt="University campus architecture"
            className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
          />
          <div className="relative z-10 text-center sm:text-left max-w-xl">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#DFF4EA]">
              Join SANKETRA
            </span>
            <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold">
              New to SANKETRA?
            </h2>
            <p className="mt-1.5 text-sm text-white/90">
              Create your account in under a minute or explore how early support flows across campus.
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 shrink-0">
            <button
              onClick={() => onNavigate('register')}
              className="px-6 py-3 rounded-xl bg-white hover:bg-[#DFF4EA] text-[#204F78] text-sm font-bold shadow-md transition-all flex items-center gap-2"
            >
              Register now
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => scrollTo('care-journey')}
              className="px-6 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-sm font-semibold backdrop-blur-sm transition-all"
            >
              Learn more
            </button>
          </div>
        </div>
      </section>

      <SiteFooter onNavigate={onNavigate} onOpenLegal={onOpenLegal} />
    </div>
  );
};
