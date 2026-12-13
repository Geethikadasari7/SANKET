import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  FileHeart,
  HeartHandshake,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquareHeart,
  Mic,
  MicOff,
  Radio,
  Send,
  Shield,
  Sparkles,
  User,
  Wallet,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatusBadge, MoodBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { analyzePersonalBaseline } from '../../engine/baselineEngine';
import { supabase } from '../../lib/supabase';
import {
  DEMO_STUDENT_APPOINTMENTS,
  DEMO_STUDENT_NOTIFICATIONS,
} from '../../data/judgeShowcaseFallback';
import {
  createDirectSupportRequest,
  createStudentCheckIn,
  fetchStudentBundle,
  updateConsentRecord,
} from '../../services/saathiApi';
import {
  AppointmentRow,
  AssignmentRow,
  CampusOffice,
  CheckInRow,
  ConsentRow,
  DaySummaryOption,
  EngagementRecordRow,
  FollowUpRow,
  MoodOption,
  NotificationRow,
  PersonalBaselineRow,
  ReferralRow,
  SupportRequestRow,
} from '../../types/database';

type StudentTab =
  | 'overview'
  | 'wellbeing'
  | 'checkin'
  | 'support'
  | 'appointments'
  | 'notifications'
  | 'privacy'
  | 'profile';

const LANGUAGE_PROMPTS: Record<
  string,
  { moodQ: string; dayQ: string; voiceHint: string }
> = {
  English: {
    moodQ: 'How are you feeling today?',
    dayQ: 'How has your day been?',
    voiceHint: 'Speak or write freely—you control what your mentor sees.',
  },
  Hindi: {
    moodQ: 'आज आप कैसा महसूस कर रहे हैं? (How are you feeling today?)',
    dayQ: 'आपका दिन कैसा रहा? (How has your day been?)',
    voiceHint: 'आप जो चाहें साझा करें—मेंटर को क्या दिखेगा यह आप तय करते हैं।',
  },
  Telugu: {
    moodQ: 'ఈ రోజు మీరు ఎలా భావిస్తున్నారు? (How are you feeling today?)',
    dayQ: 'మీ రోజు ఎలా గడిచింది? (How has your day been?)',
    voiceHint: 'స్వేచ్ఛగా పంచుకోండి—మీ మెంటర్‌కు ఏమి కనిపించాలో మీరే ఎంచుకుంటారు.',
  },
  Tamil: {
    moodQ: 'இன்று நீங்கள் எப்படி உணர்கிறீர்கள்? (How are you feeling today?)',
    dayQ: 'உங்கள் நாள் எப்படி இருந்தது? (How has your day been?)',
    voiceHint: 'சுதந்திரமாகப் பகிருங்கள்—ஆலோசகர் பார்ப்பதை நீங்களே கட்டுப்படுத்துகிறீர்கள்.',
  },
  Kannada: {
    moodQ: 'ಇಂದು ನಿಮಗೆ ಹೇಗೆ ಅನಿಸುತ್ತಿದೆ? (How are you feeling today?)',
    dayQ: 'ನಿಮ್ಮ ದಿನ ಹೇಗಿತ್ತು? (How has your day been?)',
    voiceHint: 'ಮುಕ್ತವಾಗಿ ಹಂಚಿಕೊಳ್ಳಿ—ನಿಮ್ಮ ಮಾರ್ಗದರ್ಶಕರಿಗೆ ಏನು ಕಾಣಿಸಬೇಕೆಂದು ನೀವೇ ನಿರ್ಧರಿಸಿ.',
  },
};

const MOOD_OPTIONS: MoodOption[] = ['Great', 'Good', 'Okay', 'Stressed', 'Overwhelmed'];
const DAY_OPTIONS: DaySummaryOption[] = ['Smooth', 'Steady', 'Challenging', 'Heavy'];
const CHALLENGE_OPTIONS = [
  'Academic pressure',
  'Financial concerns',
  'Personal challenges',
  'Social or relationship concerns',
  'Time management',
  'Other',
];
const CAMPUS_OFFICES: { title: CampusOffice; desc: string; icon: React.ElementType }[] = [
  {
    title: 'Academic Support',
    desc: 'Study strategies, coursework planning, attendance guidance and faculty coaching.',
    icon: BookOpen,
  },
  {
    title: 'Financial Aid',
    desc: 'Scholarship navigation, fee extension assistance and emergency student stipends.',
    icon: Wallet,
  },
  {
    title: 'Counselling & Wellbeing',
    desc: 'Confidential personal conversations and trained campus wellbeing counsellors.',
    icon: FileHeart,
  },
  {
    title: 'Student Welfare',
    desc: 'Hostel adjustment, peer community integration and practical campus welfare help.',
    icon: HeartHandshake,
  },
];

interface StudentDashboardProps {
  onGoHome: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({ onGoHome }) => {
  const { profile, studentRecord, signOut, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<StudentTab>('overview');
  const [mobileMenu, setMobileMenu] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [realtimeReady, setRealtimeReady] = useState(false);

  // Database state
  const [checkIns, setCheckIns] = useState<CheckInRow[]>([]);
  const [requests, setRequests] = useState<SupportRequestRow[]>([]);
  const [referrals, setReferrals] = useState<ReferralRow[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpRow[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [consent, setConsent] = useState<ConsentRow | null>(null);
  const [baseline, setBaseline] = useState<PersonalBaselineRow | null>(null);
  const [engagement, setEngagement] = useState<EngagementRecordRow[]>([]);
  const [assignment, setAssignment] = useState<AssignmentRow | null>(null);

  // Silent Signal form state
  const [mood, setMood] = useState<MoodOption>('Okay');
  const [daySummary, setDaySummary] = useState<DaySummaryOption>('Steady');
  const [challenges, setChallenges] = useState<string[]>([]);
  const [language, setLanguage] = useState(studentRecord?.preferred_language || 'English');
  const [publicSummary, setPublicSummary] = useState('');
  const [privateJournal, setPrivateJournal] = useState('');
  const [contactPreference, setContactPreference] = useState<
    'Yes, please.' | 'Not right now.' | 'I would like more information.'
  >('Not right now.');
  const [requestSupportFlag, setRequestSupportFlag] = useState(false);
  const [shareCheckIn, setShareCheckIn] = useState(true);
  const [submittingCheckIn, setSubmittingCheckIn] = useState(false);
  const [checkInToast, setCheckInToast] = useState<string | null>(null);
  const [isListeningVoice, setIsListeningVoice] = useState(false);

  // Support Request state
  const [reqOffice, setReqOffice] = useState<CampusOffice>('Academic Support');
  const [reqDesc, setReqDesc] = useState('');
  const [reqMethod, setReqMethod] = useState('Campus Email');
  const [reqTime, setReqTime] = useState('Afternoon (2 PM – 5 PM)');
  const [reqShare, setReqShare] = useState(true);
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqToast, setReqToast] = useState<string | null>(null);

  // Demo seed state & Profile edit state
  const [seedingDemo, setSeedingDemo] = useState(false);
  const [readDemoNotifIds, setReadDemoNotifIds] = useState<string[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileToast, setProfileToast] = useState<string | null>(null);
  const [editName, setEditName] = useState(profile?.full_name || '');
  const [editPhone, setEditPhone] = useState(profile?.phone || '');
  const [editDept, setEditDept] = useState(profile?.department || '');
  const [editYear, setEditYear] = useState(studentRecord?.year_of_study || 'Second Year');

  const assignedMentorId = assignment?.mentor_id ?? null;
  const assignedMentorProfileId = assignment?.mentors?.profiles?.id ?? null;
  const assignedMentorName = assignment?.mentors?.profiles?.full_name ?? 'Awaiting assignment';

  const loadData = useCallback(async () => {
    if (!studentRecord || !profile) return;
    try {
      const bundle = await fetchStudentBundle(studentRecord.id, profile.id);
      setCheckIns(bundle.checkIns);
      setRequests(bundle.requests);
      setReferrals(bundle.referrals);
      setFollowUps(bundle.followUps);
      setAppointments(bundle.appointments);
      setNotifications(bundle.notifications);
      setConsent(bundle.consent);
      setBaseline(bundle.baseline);
      setEngagement(bundle.engagement);
      setAssignment(bundle.assignment);
      if (bundle.consent) {
        setShareCheckIn(bundle.consent.share_checkins_with_mentor);
      }
    } finally {
      setLoading(false);
    }
  }, [studentRecord, profile]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Real-time Postgres subscriptions
  useEffect(() => {
    if (!supabase || !studentRecord || !profile) return;
    const sb = supabase;
    const channel = sb
      .channel(`student-live-${studentRecord.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'student_checkins', filter: `student_id=eq.${studentRecord.id}` },
        () => void loadData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'support_requests', filter: `student_id=eq.${studentRecord.id}` },
        () => void loadData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'referrals', filter: `student_id=eq.${studentRecord.id}` },
        () => void loadData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'followups', filter: `student_id=eq.${studentRecord.id}` },
        () => void loadData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'appointments', filter: `student_id=eq.${studentRecord.id}` },
        () => void loadData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `recipient_profile_id=eq.${profile.id}` },
        () => void loadData()
      )
      .subscribe((status) => {
        setRealtimeReady(status === 'SUBSCRIBED');
      });

    return () => {
      void sb.removeChannel(channel);
    };
  }, [studentRecord, profile, loadData]);

  const baselineAnalysis = useMemo(
    () => analyzePersonalBaseline(engagement, baseline, consent),
    [engagement, baseline, consent]
  );

  const effectiveAppointments = appointments.length > 0 ? appointments : DEMO_STUDENT_APPOINTMENTS;
  const effectiveNotifications = useMemo(() => {
    const source = notifications.length > 0 ? notifications : DEMO_STUDENT_NOTIFICATIONS;
    return source.map((n) =>
      n.id.startsWith('demo-') && readDemoNotifIds.includes(n.id)
        ? { ...n, is_read: true }
        : n
    );
  }, [notifications, readDemoNotifIds]);

  // Only show unread sidebar notification count for genuine live database notifications
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.is_read).length,
    [notifications]
  );

  const speechSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const handleVoiceCapture = () => {
    if (!speechSupported) return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) return;

    // Minimal Web Speech API capture
    const recognition = new SpeechRec() as {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    setIsListeningVoice(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setPublicSummary((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => setIsListeningVoice(false);
    recognition.onend = () => setIsListeningVoice(false);
    recognition.start();
  };

  const handleSubmitCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentRecord || !profile) return;
    setSubmittingCheckIn(true);
    setCheckInToast(null);
    try {
      await createStudentCheckIn({
        studentId: studentRecord.id,
        studentProfileId: profile.id,
        studentName: profile.full_name,
        assignedMentorId,
        assignedMentorProfileId,
        mood,
        daySummary,
        challenges,
        publicSummary,
        privateJournalNote: privateJournal,
        language,
        contactPreference,
        requestSupport: requestSupportFlag,
        sharedWithMentor: shareCheckIn && (consent?.share_checkins_with_mentor ?? true),
      });
      setPublicSummary('');
      setPrivateJournal('');
      setChallenges([]);
      setCheckInToast(
        requestSupportFlag || contactPreference === 'Yes, please.'
          ? 'Check-in saved. Your assigned mentor has been notified in real time.'
          : 'Check-in saved to your personal well-being record.'
      );
      await loadData();
    } catch (err) {
      setCheckInToast(err instanceof Error ? err.message : 'Unable to save check-in.');
    } finally {
      setSubmittingCheckIn(false);
    }
  };

  const handleSupportRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentRecord || !profile) return;
    setSubmittingReq(true);
    setReqToast(null);
    try {
      const created = await createDirectSupportRequest({
        studentId: studentRecord.id,
        studentProfileId: profile.id,
        studentName: profile.full_name,
        mentorId: assignedMentorId,
        mentorProfileId: assignedMentorProfileId,
        category: reqOffice,
        description: reqDesc,
        preferredMethod: reqMethod,
        preferredTime: reqTime,
        shareWithMentor: reqShare,
      });
      setReqDesc('');
      setReqToast(`Support request submitted (${created.confirmation_code}).`);
      await loadData();
    } catch (err) {
      setReqToast(err instanceof Error ? err.message : 'Unable to submit support request.');
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleToggleConsent = async (key: keyof ConsentRow, value: boolean | string) => {
    if (!studentRecord) return;
    try {
      const updated = await updateConsentRecord(studentRecord.id, { [key]: value });
      setConsent(updated);
    } catch {
      // handled gracefully
    }
  };

  const handleSeedSyntheticDemo = async () => {
    if (!supabase || !studentRecord) return;
    setSeedingDemo(true);
    try {
      const { error } = await supabase.rpc('seed_student_judge_demo', {
        target_student_id: studentRecord.id,
      });
      if (error) {
        await supabase.rpc('seed_synthetic_student_history', {
          target_student_id: studentRecord.id,
        });
      }
      await loadData();
    } finally {
      setSeedingDemo(false);
    }
  };

  const handleMarkRead = async (notif: NotificationRow) => {
    if (notif.id.startsWith('demo-')) {
      setReadDemoNotifIds((prev) => (prev.includes(notif.id) ? prev : [...prev, notif.id]));
    } else if (supabase && !notif.is_read) {
      await supabase.from('notifications').update({ is_read: true }).eq('id', notif.id);
      await loadData();
    }
    if (notif.link_tab === 'support') setActiveTab('support');
    else if (notif.link_tab === 'appointments') setActiveTab('appointments');
    else if (notif.link_tab === 'checkin') setActiveTab('checkin');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !profile || !studentRecord) return;
    setSavingProfile(true);
    setProfileToast(null);
    try {
      await supabase
        .from('profiles')
        .update({
          full_name: editName.trim(),
          phone: editPhone.trim() || null,
          department: editDept.trim(),
        })
        .eq('id', profile.id);
      await supabase
        .from('students')
        .update({ year_of_study: editYear, preferred_language: language })
        .eq('id', studentRecord.id);
      await refreshProfile();
      setProfileToast('Profile saved to database.');
    } catch (err) {
      setProfileToast(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const navItems: { id: StudentTab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'wellbeing', label: 'My Well-being', icon: Activity },
    { id: 'checkin', label: 'Daily Check-in', icon: MessageSquareHeart },
    { id: 'support', label: 'My Support', icon: HeartHandshake },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount || undefined },
    { id: 'privacy', label: 'Privacy & Consent', icon: Shield },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const langPrompt = LANGUAGE_PROMPTS[language] || LANGUAGE_PROMPTS.English;

  const studentInitials = (profile?.full_name || 'S')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col text-slate-800">
      {/* Top Navbar with Left 3-Line Drawer Toggle & Right Profile Icon + Logout */}
      <header className="bg-[#204F78] text-white px-4 sm:px-6 h-16 flex items-center justify-between sticky top-0 z-40 shadow-sm border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenu(true)}
            aria-label="Open navigation menu"
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 flex items-center justify-center shrink-0">
              <img
                src="/images/sanket-logo-light.png"
                alt="SANKETRA logo"
                className="w-full h-full object-contain"
              />
            </span>
            <div>
              <div className="font-heading font-bold text-lg tracking-tight leading-none">
                SANKETRA
              </div>
              <div className="text-[11px] text-[#DFF4EA]/90 mt-0.5 hidden sm:block">
                Student Companion
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 relative">
          <span
            className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
              realtimeReady
                ? 'bg-[#DFF4EA] text-[#117A72] border-[#A5DEC4]'
                : 'bg-white/10 text-white/85 border-white/20'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            {realtimeReady ? 'Realtime Live' : 'Connecting...'}
          </span>

          {/* Top-Right Profile Icon Button */}
          <button
            type="button"
            onClick={() => setProfileOpen((p) => !p)}
            aria-label="Open student profile details"
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 transition-colors"
          >
            <span className="w-7 h-7 rounded-full bg-[#159A91] text-white text-xs font-bold flex items-center justify-center">
              {studentInitials || <User className="w-3.5 h-3.5" />}
            </span>
            <span className="hidden sm:inline text-xs font-semibold text-white max-w-[130px] truncate">
              {profile?.full_name || 'Student'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              void signOut().then(() => onGoHome());
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#159A91] hover:bg-[#118078] text-xs font-semibold text-white shadow-sm transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-12 w-72 bg-white text-slate-800 rounded-2xl shadow-xl border border-slate-200 p-4 z-50 space-y-3">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                <div className="w-10 h-10 rounded-full bg-[#204F78] text-white font-bold text-sm flex items-center justify-center shrink-0">
                  {studentInitials || <User className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="font-heading font-bold text-sm text-[#204F78] truncate">
                    {profile?.full_name || 'Student'}
                  </div>
                  <div className="text-xs text-slate-500 truncate">{profile?.email}</div>
                </div>
              </div>
              <div className="text-xs space-y-1.5 text-slate-600">
                <div>
                  Department: <strong className="text-[#204F78]">{profile?.department || '—'}</strong>
                </div>
                <div>
                  Year:{' '}
                  <strong className="text-[#204F78]">
                    {studentRecord?.year_of_study || 'Second Year'}
                  </strong>
                </div>
                <div>
                  Student ID:{' '}
                  <strong className="text-[#204F78]">
                    {studentRecord?.student_code || 'STU2026-DEMO'}
                  </strong>
                </div>
                <div>
                  Mentor: <strong className="text-[#159A91]">{assignedMentorName}</strong>
                </div>
              </div>
              <div className="pt-1 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('profile');
                    setProfileOpen(false);
                  }}
                  className="flex-1 py-2 rounded-xl bg-[#E8F2FC] hover:bg-[#d7e8fa] text-[#204F78] text-xs font-semibold"
                >
                  Edit Full Profile
                </button>
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-500 hover:text-slate-700"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Left Sliding Navigation Drawer */}
      <AnimatePresence>
        {mobileMenu && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileMenu(false)}
              className="fixed inset-0 bg-[#0F2A44]/50 backdrop-blur-[1px] z-50"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 32 }}
              className="fixed top-0 left-0 bottom-0 w-72 bg-[#204F78] text-white z-50 flex flex-col shadow-2xl border-r border-white/15"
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
                    <div className="text-[11px] text-[#DFF4EA]/90 mt-1">Student Companion</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenu(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg hover:bg-white/15 text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenu(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#159A91] text-white shadow-sm'
                          : 'text-white/85 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.badge ? (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#DFF4EA] text-[#204F78]">
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>

              <div className="p-3 border-t border-white/10">
                <button
                  onClick={() => {
                    void signOut().then(() => onGoHome());
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-white/90 hover:bg-white/10"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#204F78]">
              Hello, {profile?.full_name || 'Student'}!
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Your well-being matters. We’re here to listen.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 md:hidden">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                realtimeReady
                  ? 'bg-[#DFF4EA] text-[#117A72] border-[#A5DEC4]'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {realtimeReady ? 'Realtime Live' : 'Connecting...'}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-sm text-slate-500">
            Loading your SANKETRA records...
          </div>
        ) : (
          <>
            {/* OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="md:col-span-2 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between gap-5">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-[#F0E8F8] text-[#204F78]">
                        <Sparkles className="w-3.5 h-3.5" />
                        Silent Signal Check-in
                      </div>
                      <h2 className="mt-3 font-heading text-xl font-bold text-[#204F78]">
                        How are you feeling today?
                      </h2>
                      <p className="mt-1.5 text-sm text-slate-600">
                        Share a quick voluntary check-in or reach out directly to your mentor—with full control over what is shared.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => setActiveTab('checkin')}
                        className="px-5 py-2.5 rounded-xl bg-[#159A91] hover:bg-[#118078] text-white text-sm font-semibold transition-colors"
                      >
                        Complete Daily Check-in
                      </button>
                      <button
                        onClick={() => setActiveTab('support')}
                        className="px-5 py-2.5 rounded-xl bg-[#E8F2FC] hover:bg-[#d7e8fa] text-[#204F78] text-sm font-semibold transition-colors"
                      >
                        Request Support
                      </button>
                      {checkIns.length === 0 && requests.length === 0 && (
                        <button
                          onClick={() => void handleSeedSyntheticDemo()}
                          disabled={seedingDemo}
                          className="px-4 py-2.5 rounded-xl bg-[#F0E8F8] hover:bg-[#e5d8f3] text-[#204F78] text-xs font-semibold transition-colors"
                        >
                          {seedingDemo ? 'Loading Demo...' : 'Load Sample Demo Journey'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3 text-sm">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Student Context
                    </div>
                    <div>
                      <span className="text-slate-500">Department:</span>{' '}
                      <strong className="text-[#204F78]">{profile?.department}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Year:</span>{' '}
                      <strong className="text-[#204F78]">{studentRecord?.year_of_study}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Assigned Mentor:</span>{' '}
                      <strong className="text-[#159A91]">{assignedMentorName}</strong>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs text-slate-500">Latest Check-in</span>
                      <MoodBadge mood={checkIns[0]?.mood} />
                    </div>
                  </div>
                </div>

                {/* Personal Baseline Status Card */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 font-heading font-bold text-lg text-[#204F78]">
                        <Compass className="w-5 h-5 text-[#2879B5]" />
                        Personal Baseline Intelligence
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{baselineAnalysis.statusMessage}</p>
                    </div>
                    <button
                      onClick={() => setActiveTab('wellbeing')}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#204F78] hover:bg-slate-50 shrink-0"
                    >
                      View Routine Trends →
                    </button>
                  </div>
                </div>

                {/* Recent Support Snapshot */}
                <div className="grid sm:grid-cols-2 gap-5">
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <h3 className="font-heading font-bold text-base text-[#204F78]">
                      Active Support & Referrals
                    </h3>
                    {requests.length === 0 && referrals.length === 0 ? (
                      <p className="mt-3 text-sm text-slate-500">
                        No active support requests right now. Use Daily Check-in or My Support whenever you want guidance.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {referrals.slice(0, 3).map((ref) => (
                          <div
                            key={ref.id}
                            className="p-3 rounded-xl bg-[#F7F9FC] border border-slate-200 flex items-center justify-between gap-3"
                          >
                            <div>
                              <div className="text-sm font-semibold text-[#204F78]">
                                {ref.campus_office}
                              </div>
                              <div className="text-xs text-slate-500 truncate max-w-[220px]">
                                {ref.reason}
                              </div>
                            </div>
                            <StatusBadge status={ref.status} />
                          </div>
                        ))}
                        {requests.slice(0, 2).map((req) => (
                          <div
                            key={req.id}
                            className="p-3 rounded-xl bg-[#F7F9FC] border border-slate-200 flex items-center justify-between gap-3"
                          >
                            <div>
                              <div className="text-sm font-semibold text-[#204F78]">
                                {req.category} ({req.confirmation_code})
                              </div>
                              <div className="text-xs text-slate-500">{req.preferred_method}</div>
                            </div>
                            <StatusBadge status={req.status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading font-bold text-base text-[#204F78]">
                        Upcoming Appointments & Follow-ups
                      </h3>
                      {appointments.length === 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F0E8F8] text-[#204F78]">
                          Demo Preview
                        </span>
                      )}
                    </div>
                    <div className="mt-4 space-y-3">
                      {effectiveAppointments.slice(0, 2).map((apt) => (
                        <div
                          key={apt.id}
                          className="p-3 rounded-xl bg-[#DFF4EA]/60 border border-[#B5E5D0] flex items-center justify-between"
                        >
                          <div>
                            <div className="text-sm font-semibold text-[#204F78]">
                              {apt.scheduled_date} · {apt.scheduled_time}
                            </div>
                            <div className="text-xs text-slate-600">{apt.location_or_mode}</div>
                          </div>
                          <StatusBadge status={apt.status} />
                        </div>
                      ))}
                      {followUps.slice(0, 2).map((fu) => (
                        <div
                          key={fu.id}
                          className="p-3 rounded-xl bg-[#F7F9FC] border border-slate-200 flex items-center justify-between"
                        >
                          <div>
                            <div className="text-sm font-semibold text-[#204F78]">
                              {fu.action_required}
                            </div>
                            <div className="text-xs text-slate-500">Due {fu.due_date}</div>
                          </div>
                          <StatusBadge status={fu.status} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* MY WELL-BEING / PERSONAL BASELINE */}
            {activeTab === 'wellbeing' && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="font-heading text-xl font-bold text-[#204F78]">
                        My Routine & Personal Baseline
                      </h2>
                      <p className="text-sm text-slate-600 mt-1">
                        {baselineAnalysis.statusMessage}
                      </p>
                    </div>
                    {!baselineAnalysis.sufficientHistory && (
                      <button
                        onClick={() => void handleSeedSyntheticDemo()}
                        disabled={seedingDemo}
                        className="px-4 py-2.5 rounded-xl bg-[#2879B5] hover:bg-[#20669a] disabled:opacity-60 text-white text-xs font-semibold shrink-0"
                      >
                        {seedingDemo
                          ? 'Generating Demo Routine...'
                          : 'Load Synthetic 6-Week Demo Baseline'}
                      </button>
                    )}
                  </div>

                  {!baselineAnalysis.sufficientHistory ? (
                    <div className="mt-6 p-6 rounded-2xl bg-[#E8F2FC] border border-[#C3DCF4] text-[#204F78]">
                      <div className="font-heading font-bold text-lg">
                        Building your personal baseline
                      </div>
                      <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                        SANKETRA never invents scores or compares you to classmates. Once at least 3 routine periods are recorded under your consent, your personal baseline comparison appears here. For live Co-Innovation Day demonstration, you may load synthetic demonstration history using the button above.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200">
                          <div className="text-xs text-slate-500">Attendance vs Personal Baseline</div>
                          <div className="mt-1 font-heading text-2xl font-bold text-[#204F78]">
                            {baselineAnalysis.recentAttendance ?? '--'}%
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            Typical baseline: {baselineAnalysis.attendanceBaseline ?? '--'}%
                          </div>
                        </div>
                        <div className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200">
                          <div className="text-xs text-slate-500">Academic Participation</div>
                          <div className="mt-1 font-heading text-2xl font-bold text-[#2879B5]">
                            {baselineAnalysis.recentAcademic ?? '--'}%
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            Typical baseline: {baselineAnalysis.academicBaseline ?? '--'}%
                          </div>
                        </div>
                        <div className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200">
                          <div className="text-xs text-slate-500">Mentoring Engagement</div>
                          <div className="mt-1 font-heading text-2xl font-bold text-[#159A91]">
                            {baselineAnalysis.recentMentoring ?? '--'}%
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            Baseline status: {baselineAnalysis.hasMeaningfulShift ? 'Notable shift' : 'Steady'}
                          </div>
                        </div>
                      </div>

                      <div className="mt-6 h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={engagement}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="period_label" tick={{ fontSize: 12 }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                            <Tooltip />
                            <Line
                              type="monotone"
                              dataKey="attendance_pct"
                              name="Attendance %"
                              stroke="#204F78"
                              strokeWidth={2.5}
                            />
                            <Line
                              type="monotone"
                              dataKey="academic_pct"
                              name="Academic %"
                              stroke="#2879B5"
                              strokeWidth={2.5}
                            />
                            <Line
                              type="monotone"
                              dataKey="mentoring_pct"
                              name="Mentoring %"
                              stroke="#159A91"
                              strokeWidth={2.5}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="mt-4 p-4 rounded-xl bg-[#DFF4EA]/60 border border-[#B5E5D0] text-xs text-slate-700">
                        <strong>Explainability Note:</strong> Your activity trends help your mentor notice when supportive outreach may help. SANKETRA never calculates clinical scores or automated mental-health labels.
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* DAILY CHECK-IN / SILENT SIGNAL */}
            {activeTab === 'checkin' && (
              <div className="grid lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleSubmitCheckIn}
                  className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-heading text-xl font-bold text-[#204F78]">
                        Silent Signal — Daily Check-in
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">{langPrompt.voiceHint}</p>
                    </div>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium bg-white"
                    >
                      {Object.keys(LANGUAGE_PROMPTS).map((lang) => (
                        <option key={lang}>{lang}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[#204F78] mb-2">
                      1. {langPrompt.moodQ}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {MOOD_OPTIONS.map((opt) => (
                        <button
                          type="button"
                          key={opt}
                          onClick={() => setMood(opt)}
                          className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                            mood === opt
                              ? 'bg-[#204F78] text-white border-[#204F78]'
                              : 'bg-[#F7F9FC] text-slate-700 border-slate-200 hover:border-[#2879B5]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[#204F78] mb-2">
                      2. {langPrompt.dayQ}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {DAY_OPTIONS.map((opt) => (
                        <button
                          type="button"
                          key={opt}
                          onClick={() => setDaySummary(opt)}
                          className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                            daySummary === opt
                              ? 'bg-[#159A91] text-white border-[#159A91]'
                              : 'bg-[#F7F9FC] text-slate-700 border-slate-200'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[#204F78] mb-2">
                      3. Are you facing any challenges? (Optional)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {CHALLENGE_OPTIONS.map((item) => {
                        const selected = challenges.includes(item);
                        return (
                          <button
                            type="button"
                            key={item}
                            onClick={() =>
                              setChallenges((prev) =>
                                selected ? prev.filter((x) => x !== item) : [...prev, item]
                              )
                            }
                            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                              selected
                                ? 'bg-[#F0E8F8] text-[#204F78] border-[#204F78]'
                                : 'bg-white text-slate-600 border-slate-200'
                            }`}
                          >
                            {item}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-sm font-semibold text-[#204F78]">
                        Share a quick note for your mentor (Optional)
                      </label>
                      {speechSupported ? (
                        <button
                          type="button"
                          onClick={handleVoiceCapture}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                            isListeningVoice
                              ? 'bg-[#159A91] text-white'
                              : 'bg-[#E8F2FC] text-[#2879B5]'
                          }`}
                        >
                          <Mic className="w-3.5 h-3.5" />
                          {isListeningVoice ? 'Listening...' : 'Voice-to-Text'}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <MicOff className="w-3 h-3" /> Voice input unavailable in browser
                        </span>
                      )}
                    </div>
                    <textarea
                      rows={3}
                      value={publicSummary}
                      onChange={(e) => setPublicSummary(e.target.value)}
                      placeholder="Shared only when consent to share check-in summary is enabled..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                    />
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#F0E8F8]/60 border border-[#D8C5EC]">
                    <label className="block text-xs font-semibold text-[#204F78] mb-1">
                      Private Personal Reflection (Never shown to mentors)
                    </label>
                    <textarea
                      rows={2}
                      value={privateJournal}
                      onChange={(e) => setPrivateJournal(e.target.value)}
                      placeholder="Write privately for yourself only..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <label className="block text-sm font-semibold text-[#204F78]">
                      4. Would you like to speak with a mentor?
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {(
                        ['Yes, please.', 'Not right now.', 'I would like more information.'] as const
                      ).map((pref) => (
                        <button
                          type="button"
                          key={pref}
                          onClick={() => {
                            setContactPreference(pref);
                            if (pref === 'Yes, please.') setRequestSupportFlag(true);
                          }}
                          className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
                            contactPreference === pref
                              ? 'bg-[#2879B5] text-white border-[#2879B5]'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {pref}
                        </button>
                      ))}
                    </div>

                    <label className="flex items-center gap-2 text-xs text-slate-700 pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={shareCheckIn}
                        onChange={(e) => setShareCheckIn(e.target.checked)}
                        className="rounded text-[#159A91]"
                      />
                      Share my check-in mood & summary note with my assigned mentor ({assignedMentorName})
                    </label>

                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={requestSupportFlag}
                        onChange={(e) => setRequestSupportFlag(e.target.checked)}
                        className="rounded text-[#159A91]"
                      />
                      Notify my mentor in real time that I want human support
                    </label>
                  </div>

                  {checkInToast && (
                    <div className="p-3 rounded-xl bg-[#DFF4EA] border border-[#A5DEC4] text-sm text-[#117A72] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{checkInToast}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submittingCheckIn}
                    className="w-full py-3 rounded-xl bg-[#159A91] hover:bg-[#118078] disabled:opacity-60 text-white font-semibold text-sm transition-colors"
                  >
                    {submittingCheckIn ? 'Submitting Check-in...' : 'Submit Check-in'}
                  </button>
                </form>

                {/* Recent Check-in History */}
                <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                  <h3 className="font-heading font-bold text-lg text-[#204F78]">
                    My Check-in History
                  </h3>
                  {checkIns.length === 0 ? (
                    <p className="mt-4 text-sm text-slate-500">
                      Your submitted check-ins appear here immediately after saving.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-3 max-h-[540px] overflow-y-auto pr-1">
                      {checkIns.map((ci) => (
                        <div
                          key={ci.id}
                          className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <MoodBadge mood={ci.mood} />
                            <span className="text-[11px] text-slate-500">
                              {new Date(ci.created_at).toLocaleString()}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600">
                            Day: <strong>{ci.day_summary}</strong> ·{' '}
                            {ci.shared_with_mentor ? 'Shared with mentor' : 'Kept private'}
                          </div>
                          {ci.public_summary && (
                            <p className="text-xs text-slate-700 italic">“{ci.public_summary}”</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* MY SUPPORT */}
            {activeTab === 'support' && (
              <div className="space-y-6">
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {CAMPUS_OFFICES.map((office) => {
                    const Icon = office.icon;
                    return (
                      <div
                        key={office.title}
                        className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="w-10 h-10 rounded-xl bg-[#E8F2FC] text-[#2879B5] flex items-center justify-center">
                            <Icon className="w-5 h-5" />
                          </div>
                          <h3 className="mt-3 font-heading font-bold text-base text-[#204F78]">
                            {office.title}
                          </h3>
                          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                            {office.desc}
                          </p>
                        </div>
                        <button
                          onClick={() => setReqOffice(office.title)}
                          className="w-full py-2 rounded-xl bg-[#F7F9FC] hover:bg-[#DFF4EA] text-[#204F78] text-xs font-semibold border border-slate-200"
                        >
                          Select Office
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="grid lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSupportRequest}
                    className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4"
                  >
                    <h2 className="font-heading text-lg font-bold text-[#204F78]">
                      Request Support Directly
                    </h2>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Support Category
                      </label>
                      <select
                        value={reqOffice}
                        onChange={(e) => setReqOffice(e.target.value as CampusOffice)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        {CAMPUS_OFFICES.map((o) => (
                          <option key={o.title}>{o.title}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        What would help right now? (Optional)
                      </label>
                      <textarea
                        rows={3}
                        value={reqDesc}
                        onChange={(e) => setReqDesc(e.target.value)}
                        placeholder="Share context for your mentor or campus office..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Contact Method
                        </label>
                        <select
                          value={reqMethod}
                          onChange={(e) => setReqMethod(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        >
                          <option>Campus Email</option>
                          <option>In-person Mentor Office</option>
                          <option>Video Call</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Preferred Time
                        </label>
                        <select
                          value={reqTime}
                          onChange={(e) => setReqTime(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                        >
                          <option>Morning (9 AM – 12 PM)</option>
                          <option>Afternoon (2 PM – 5 PM)</option>
                          <option>Flexible</option>
                        </select>
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={reqShare}
                        onChange={(e) => setReqShare(e.target.checked)}
                        className="rounded text-[#159A91]"
                      />
                      Share this request with my assigned mentor ({assignedMentorName})
                    </label>
                    {reqToast && (
                      <div className="p-3 rounded-xl bg-[#DFF4EA] text-[#117A72] text-xs font-medium">
                        {reqToast}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={submittingReq}
                      className="w-full py-2.5 rounded-xl bg-[#204F78] hover:bg-[#193f60] text-white font-semibold text-sm flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      {submittingReq ? 'Submitting...' : 'Submit Support Request'}
                    </button>
                  </form>

                  <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                    <h2 className="font-heading text-lg font-bold text-[#204F78]">
                      My Support Requests, Referrals & Follow-up History
                    </h2>
                    <div className="space-y-3">
                      {referrals.map((ref) => (
                        <div
                          key={ref.id}
                          className="p-4 rounded-xl bg-[#E8F2FC]/60 border border-[#C3DCF4] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-[#204F78]">
                              Referral → {ref.campus_office}
                            </span>
                            <StatusBadge status={ref.status} />
                          </div>
                          <p className="text-xs text-slate-700">{ref.reason}</p>
                          <div className="text-[11px] text-slate-500">
                            {ref.acknowledged ? 'Acknowledged by office' : 'Pending office acknowledgement'} ·{' '}
                            {new Date(ref.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      ))}

                      {followUps.map((fu) => (
                        <div
                          key={fu.id}
                          className="p-4 rounded-xl bg-[#DFF4EA]/50 border border-[#B5E5D0] flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-sm font-semibold text-[#204F78]">
                              Follow-up: {fu.action_required}
                            </div>
                            <div className="text-xs text-slate-600">
                              Due {fu.due_date} {fu.notes ? `· ${fu.notes}` : ''}
                            </div>
                          </div>
                          <StatusBadge status={fu.status} />
                        </div>
                      ))}

                      {requests.map((req) => (
                        <div
                          key={req.id}
                          className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-sm font-semibold text-[#204F78]">
                              {req.category} · {req.confirmation_code}
                            </div>
                            <div className="text-xs text-slate-600">
                              {req.description || 'Direct support request'} ({req.preferred_method})
                            </div>
                          </div>
                          <StatusBadge status={req.status} />
                        </div>
                      ))}

                      {referrals.length === 0 && followUps.length === 0 && requests.length === 0 && (
                        <p className="text-sm text-slate-500">
                          Nothing submitted yet. Your support journey updates appear here in real time.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* APPOINTMENTS */}
            {activeTab === 'appointments' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-xl font-bold text-[#204F78]">
                    Scheduled Appointments
                  </h2>
                  {appointments.length === 0 && (
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#F0E8F8] text-[#204F78]">
                      Judge Showcase Preview
                    </span>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  {effectiveAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm text-[#204F78]">
                          {apt.scheduled_date} at {apt.scheduled_time}
                        </span>
                        <StatusBadge status={apt.status} />
                      </div>
                      <div className="text-xs text-slate-600">{apt.location_or_mode}</div>
                      {apt.notes && <p className="text-xs text-slate-500">{apt.notes}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* NOTIFICATIONS */}
            {activeTab === 'notifications' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-xl font-bold text-[#204F78]">Notifications</h2>
                  {notifications.length === 0 && (
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#F0E8F8] text-[#204F78]">
                      Judge Showcase Preview
                    </span>
                  )}
                </div>
                <div className="space-y-3">
                  {effectiveNotifications.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => void handleMarkRead(n)}
                      className={`w-full text-left p-4 rounded-xl border transition-colors flex items-start justify-between gap-4 ${
                        n.is_read
                          ? 'bg-white border-slate-200'
                          : 'bg-[#E8F2FC]/70 border-[#2879B5]/40'
                      }`}
                    >
                      <div>
                        <div className="font-semibold text-sm text-[#204F78]">{n.title}</div>
                        <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[11px] text-slate-500 block">
                          {new Date(n.created_at).toLocaleString()}
                        </span>
                        {!n.is_read && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#159A91] text-white text-[10px] font-bold">
                            New
                          </span>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* PRIVACY & CONSENT */}
            {activeTab === 'privacy' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#DFF4EA] text-[#159A91] flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-heading text-xl font-bold text-[#204F78]">
                      Privacy & Consent Controls
                    </h2>
                    <p className="text-sm text-slate-600 mt-0.5">
                      Control what routine indicators and voluntary check-in details are shared with your assigned mentor. Accessing support never requires optional analytics.
                    </p>
                  </div>
                </div>

                {consent && (
                  <div className="space-y-3">
                    {(
                      [
                        {
                          key: 'participate_checkins',
                          label: 'Participate in voluntary daily check-ins',
                          desc: 'Enables Silent Signal check-ins on your dashboard.',
                        },
                        {
                          key: 'share_checkins_with_mentor',
                          label: 'Share check-in mood & summary with assigned mentor',
                          desc: 'Allows your mentor to view mood and optional check-in summaries.',
                        },
                        {
                          key: 'enable_attendance_indicator',
                          label: 'Include attendance trend in personal baseline',
                          desc: 'Compares recent attendance solely against your own historical routine.',
                        },
                        {
                          key: 'enable_academic_indicator',
                          label: 'Include academic participation trend in personal baseline',
                          desc: 'Compares submission patterns against your own baseline.',
                        },
                        {
                          key: 'enable_checkin_pattern',
                          label: 'Include check-in rhythm indicator',
                          desc: 'Notes sudden pauses in regular check-ins without exposing text notes.',
                        },
                      ] as { key: keyof ConsentRow; label: string; desc: string }[]
                    ).map((item) => {
                      const val = Boolean(consent[item.key]);
                      return (
                        <div
                          key={item.key}
                          className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200 flex items-center justify-between gap-4"
                        >
                          <div>
                            <div className="font-semibold text-sm text-[#204F78]">{item.label}</div>
                            <div className="text-xs text-slate-500 mt-0.5">{item.desc}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleToggleConsent(item.key, !val)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                              val
                                ? 'bg-[#159A91] text-white'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {val ? 'Enabled' : 'Disabled'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="p-4 rounded-xl bg-[#F0E8F8] border border-[#D8C5EC] text-xs text-[#204F78] leading-relaxed">
                  <strong>Safeguarding Notice:</strong> Private journal notes are withheld from mentors and administrators. However, SANKETRA cannot promise absolute confidentiality in situations where a student clearly discloses immediate harm requiring urgent institutional safeguarding escalation.
                </div>
              </div>
            )}

            {/* PROFILE */}
            {activeTab === 'profile' && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm max-w-2xl space-y-4"
              >
                <h2 className="font-heading text-xl font-bold text-[#204F78]">My Profile</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Department
                    </label>
                    <input
                      value={editDept}
                      onChange={(e) => setEditDept(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Year of Study
                    </label>
                    <select
                      value={editYear}
                      onChange={(e) => setEditYear(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option>First Year</option>
                      <option>Second Year</option>
                      <option>Third Year</option>
                      <option>Fourth Year</option>
                      <option>Postgraduate</option>
                    </select>
                  </div>
                </div>
                {profileToast && (
                  <div className="p-3 rounded-xl bg-[#DFF4EA] text-[#117A72] text-xs font-medium">
                    {profileToast}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2.5 rounded-xl bg-[#204F78] text-white text-sm font-semibold"
                >
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </form>
            )}
          </>
        )}
      </main>
    </div>
  );
};
