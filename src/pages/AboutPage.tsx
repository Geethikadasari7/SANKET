import React from 'react';
import {
  ArrowRight,
  Compass,
  Eye,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { PublicNavbar, PublicRoute } from '../components/PublicNavbar';
import { ServiceNowWordmark } from '../components/ServiceNowMark';
import { SiteFooter } from '../components/SiteFooter';
import { SupabaseSetupBanner } from '../components/SupabaseSetupBanner';

const TEAM_91_MEMBERS: {
  name: string;
  role?: string;
  university: string;
  photo: string | null;
}[] = [
  {
    name: 'Geethika Dasari',
    role: 'Team Lead',
    university: 'Pragati University, Andhra Pradesh',
    photo: '/images/team/geethika.jpg',
  },
  {
    name: 'Kruthika',
    university: 'Sreenidhi University, Hyderabad',
    photo: '/images/team/krithika.jpg',
  },
  {
    name: 'Ananya',
    university: 'Maharishi Markandeshwar University, Haryana',
    photo: '/images/team/ananya.jpg',
  },
  {
    name: 'Vaibhav',
    university: 'Bennett University, Uttar Pradesh',
    photo: '/images/team/vaibhav.jpg',
  },
  {
    name: 'Likith',
    university: 'Dayananda Sagar University, Karnataka',
    photo: '/images/team/likith.jpg',
  },
  {
    name: 'Sankaran',
    university: 'Karpagam University, Tamil Nadu',
    photo: null,
  },
];

const SOUTH_INDIA_HIGHLIGHTS = [
  {
    state: 'Andhra Pradesh',
    title: 'Everyday Academic Pressure',
    desc: 'Supporting engineering & degree students before attendance drops turn into semester backlogs.',
    image: '/images/andhra-uni-ap.jpg',
  },
  {
    state: 'Tamil Nadu',
    title: 'Joined-Up Campus Advising',
    desc: 'Connecting scattered academic, financial, and hostel offices through one calm mentor workflow.',
    image: '/images/anna-university-tn.jpg',
  },
  {
    state: 'Karnataka',
    title: 'Stigma-Free Voluntary Voice',
    desc: 'Giving students a private, judgement-free channel to reach mentors early.',
    image: '/images/iisc-bengaluru-ka.jpg',
  },
];

interface AboutPageProps {
  onNavigate: (route: PublicRoute, sectionId?: string) => void;
  onOpenLegal: (tab: 'privacy' | 'terms') => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate, onOpenLegal }) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC] text-slate-800">
      <SupabaseSetupBanner />
      <PublicNavbar currentRoute="about" onNavigate={onNavigate} />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-16 w-full">
        {/* EDITORIAL HERO BANNER */}
        <section className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden grid lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DFF4EA] text-[#117A72] text-xs font-bold uppercase tracking-wider self-start">
              <Sparkles className="w-3.5 h-3.5" />
              About SANKETRA
            </div>
            <h1 className="mt-4 font-heading text-3xl sm:text-4xl lg:text-5xl font-bold text-[#204F78] leading-tight">
              Technology that listens early, so humans can step in with care
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              SANKETRA was created for ServiceNow Co-Innovation Day 2026 because university students rarely struggle all at once—warning signs appear quietly in everyday attendance, missed mentoring, and silent overwhelm long before a crisis.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={() => onNavigate('contact')}
                className="px-5 py-2.5 rounded-xl bg-[#159A91] hover:bg-[#118078] text-white text-sm font-semibold shadow-sm transition-all flex items-center gap-2"
              >
                Connect with Team 91
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('home', 'care-journey')}
                className="px-5 py-2.5 rounded-xl bg-[#F7F9FC] hover:bg-[#E8F2FC] border border-slate-200 text-[#204F78] text-sm font-semibold transition-all"
              >
                See Care Journey
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[280px] lg:min-h-full bg-[#204F78]">
            <img
              src="/images/about-wellbeing-mentorship.jpg"
              alt="Students speaking openly with a caring university mentor"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#163957]/85 via-[#204F78]/30 to-transparent flex items-end p-6">
              <div className="bg-white/15 backdrop-blur-md border border-white/20 rounded-2xl p-4 text-white w-full">
                <div className="text-xs font-bold uppercase tracking-wider text-[#DFF4EA]">
                  Beyond Prediction. Into Prevention.
                </div>
                <div className="text-sm font-medium mt-1">
                  Built around personal baselines, student consent, and human mentorship.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MISSION / VISION / PHILOSOPHY WITH COLORED SURFACE DEPTH */}
        <section className="space-y-7">
          <div className="text-center max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F2FC] text-[#2879B5] text-xs font-bold uppercase tracking-wider">
              Purpose & Values
            </span>
            <h2 className="mt-2 font-heading text-3xl sm:text-4xl font-bold text-[#204F78]">
              Our Mission, Vision & Philosophy
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-gradient-to-b from-[#E8F2FC]/60 to-white rounded-3xl overflow-hidden border border-[#C3DCF4]/80 shadow-sm hover:shadow-md transition-all">
              <div className="h-2 bg-gradient-to-r from-[#204F78] to-[#2879B5]" />
              <div className="p-7">
                <div className="w-12 h-12 rounded-2xl bg-[#204F78] text-white flex items-center justify-center shadow-sm">
                  <Compass className="w-6 h-6" />
                </div>
                <h3 className="mt-5 font-heading text-xl font-bold text-[#204F78]">Our Mission</h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Help institutions notice meaningful shifts in a student’s normal routine early, invite their honest voice, and connect them with supportive mentors and campus resources without delay.
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-b from-[#DFF4EA]/60 to-white rounded-3xl overflow-hidden border border-[#A5DEC4]/80 shadow-sm hover:shadow-md transition-all">
              <div className="h-2 bg-gradient-to-r from-[#159A91] to-[#2879B5]" />
              <div className="p-7">
                <div className="w-12 h-12 rounded-2xl bg-[#159A91] text-white flex items-center justify-center shadow-sm">
                  <Eye className="w-6 h-6" />
                </div>
                <h3 className="mt-5 font-heading text-xl font-bold text-[#204F78]">Our Vision</h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Campuses where early intervention feels welcoming and accessible—replacing three-week waiting lists and siloed referrals with joined-up human continuity.
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-b from-[#F0E8F8]/70 to-white rounded-3xl overflow-hidden border border-[#D8C5EC]/80 shadow-sm hover:shadow-md transition-all">
              <div className="h-2 bg-gradient-to-r from-[#204F78] to-[#159A91]" />
              <div className="p-7">
                <div className="w-12 h-12 rounded-2xl bg-[#2879B5] text-white flex items-center justify-center shadow-sm">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h3 className="mt-5 font-heading text-xl font-bold text-[#204F78]">
                  Human-First Philosophy
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Technology never diagnoses students or replaces counsellors. SANKETRA surfaces transparent baseline observations under student consent so people decide and care together.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* DESIGNED FOR REAL CAMPUS ECOSYSTEMS */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#2879B5]">
                Campus Context
              </span>
              <h2 className="mt-1 font-heading text-2xl sm:text-3xl font-bold text-[#204F78]">
                Designed for Everyday University Life
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SOUTH_INDIA_HIGHLIGHTS.map((item) => (
              <div
                key={item.state}
                className="group bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition-all"
              >
                <div className="h-44 overflow-hidden relative bg-[#204F78]">
                  <img
                    src={item.image}
                    alt={`${item.title} in ${item.state}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#163957]/80 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 text-[#204F78] text-xs font-bold shadow-sm">
                    <MapPin className="w-3.5 h-3.5 text-[#159A91]" />
                    {item.state}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="font-heading font-bold text-base text-[#204F78]">{item.title}</h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* TEAM 91 SECTION (CLEAN MULTI-UNIVERSITY COLLABORATION) */}
        <section id="team-91" className="space-y-7">
          <div className="bg-gradient-to-r from-[#204F78] to-[#159A91] rounded-3xl p-7 sm:p-9 text-white flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-md">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#DFF4EA] text-xs font-bold uppercase tracking-wider">
                <Users className="w-3.5 h-3.5" />
                ServiceNow Co-Innovation Day 2026
              </div>
              <h2 className="mt-3 font-heading text-3xl font-bold">Meet Team 91</h2>
              <p className="mt-2 text-sm text-white/90 leading-relaxed">
                Six student innovators from six different universities across India uniting around a single goal: making early student wellbeing support empathetic, explainable, and connected.
              </p>
            </div>
            <div className="flex flex-col items-start gap-1.5 bg-[#032D42] border border-[#62D84E]/45 rounded-2xl px-5 py-4 shadow-md shrink-0">
              <ServiceNowWordmark size="sm" />
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#62D84E]">
                Co-Innovation Day 2026
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {TEAM_91_MEMBERS.map((member) => (
              <div
                key={member.name}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition-all flex items-center gap-4"
              >
                <div className="w-20 h-20 rounded-2xl overflow-hidden shrink-0 border-2 border-[#DFF4EA] shadow-sm bg-[#E8F2FC] flex items-center justify-center">
                  {member.photo ? (
                    <img
                      src={member.photo}
                      alt={member.name}
                      className="w-full h-full object-cover object-[50%_20%]"
                    />
                  ) : (
                    <User className="w-8 h-8 text-[#204F78]/45" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading font-bold text-base text-[#204F78] truncate">
                      {member.name}
                    </h3>
                    {member.role && (
                      <span className="px-2 py-0.5 rounded-full bg-[#DFF4EA] text-[#117A72] text-[10px] font-bold uppercase tracking-wider border border-[#A5DEC4]">
                        {member.role}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-start gap-1.5 text-xs text-slate-600">
                    <GraduationCap className="w-4 h-4 text-[#159A91] shrink-0 mt-0.5" />
                    <span>{member.university}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter onNavigate={onNavigate} onOpenLegal={onOpenLegal} />
    </div>
  );
};
