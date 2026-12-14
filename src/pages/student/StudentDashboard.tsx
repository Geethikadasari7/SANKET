import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Bell,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  FileHeart,
  Globe,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  Lock,
  Mail,
  MessageSquareHeart,
  Mic,
  MicOff,
  Phone,
  Radio,
  Send,
  Shield,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  User,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardChrome } from '../../components/DashboardChrome';
import { StatusBadge, MoodBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { analyzePersonalBaseline } from '../../engine/baselineEngine';
import { supabase } from '../../lib/supabase';
import {
  DEMO_MENTOR_BASELINES,
  DEMO_MENTOR_CHECKINS,
  DEMO_MENTOR_ENGAGEMENT,
  DEMO_MENTOR_FOLLOWUPS,
  DEMO_MENTOR_REFERRALS,
  DEMO_MENTOR_REQUESTS,
  DEMO_STUDENT_APPOINTMENTS,
  DEMO_STUDENT_NOTIFICATIONS,
} from '../../data/judgeShowcaseFallback';
import {
  createDirectSupportRequest,
  createStudentCheckIn,
  fetchStudentBundle,
  updateConsentRecord,
} from '../../services/sanketraApi';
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
  const [useRahulPersona, setUseRahulPersona] = useState(true);
  const [editName, setEditName] = useState(profile?.full_name || '');
  const [editPhone, setEditPhone] = useState(profile?.phone || '');
  const [editUniversity, setEditUniversity] = useState(profile?.university || '');
  const [editDept, setEditDept] = useState(profile?.department || '');
  const [editYear, setEditYear] = useState(studentRecord?.year_of_study || 'Second Year');
  const [editStudentCode, setEditStudentCode] = useState(studentRecord?.student_code || '');

  useEffect(() => {
    if (profile) {
      setEditName((prev) => prev || profile.full_name || '');
      setEditPhone((prev) => prev || profile.phone || '');
      setEditUniversity((prev) => prev || profile.university || '');
      setEditDept((prev) => prev || profile.department || '');
    }
    if (studentRecord) {
      setEditYear((prev) => prev || studentRecord.year_of_study || 'Second Year');
      setEditStudentCode((prev) => prev || studentRecord.student_code || '');
    }
  }, [profile, studentRecord]);

  const assignedMentorId = assignment?.mentor_id ?? null;
  const assignedMentorProfileId = assignment?.mentors?.profiles?.id ?? null;
  const assignedMentorName = assignment?.mentors?.profiles?.full_name ?? 'Priya Menon';

  const displayName = useRahulPersona ? 'Rahul Sharma' : profile?.full_name || 'Rahul Sharma';
  const displayEmail = useRahulPersona ? 'rahul.sharma@sanketra.edu' : profile?.email || '';
  const displayDept = useRahulPersona
    ? 'Computer Science'
    : profile?.department || 'Computer Science';
  const displayYear = useRahulPersona
    ? 'Second Year'
    : studentRecord?.year_of_study || 'Second Year';
  const displayStudentCode = useRahulPersona
    ? 'STU2026-001'
    : studentRecord?.student_code || 'STU2026-001';
  const displayUniversity = useRahulPersona
    ? 'SANKETRA Demo University'
    : profile?.university || 'SANKETRA Demo University';
  const displayPhone = useRahulPersona ? '+91 98765 43210' : profile?.phone || 'Not added';

  const loadData = useCallback(async () => {
    if (!studentRecord || !profile) return;
    if (studentRecord.id.startsWith('demo-')) {
      setCheckIns((prev) =>
        prev.length > 0 ? prev : DEMO_MENTOR_CHECKINS.filter((c) => c.student_id === 'demo-stu-rahul')
      );
      setRequests((prev) =>
        prev.length > 0 ? prev : DEMO_MENTOR_REQUESTS.filter((r) => r.student_id === 'demo-stu-rahul')
      );
      setReferrals((prev) =>
        prev.length > 0 ? prev : DEMO_MENTOR_REFERRALS.filter((r) => r.student_id === 'demo-stu-rahul')
      );
      setFollowUps((prev) =>
        prev.length > 0 ? prev : DEMO_MENTOR_FOLLOWUPS.filter((f) => f.student_id === 'demo-stu-rahul')
      );
      setAppointments((prev) => (prev.length > 0 ? prev : DEMO_STUDENT_APPOINTMENTS));
      setNotifications((prev) => (prev.length > 0 ? prev : DEMO_STUDENT_NOTIFICATIONS));
      setEngagement((prev) =>
        prev.length > 0 ? prev : DEMO_MENTOR_ENGAGEMENT.filter((e) => e.student_id === 'demo-stu-rahul')
      );
      setBaseline((prev) => prev || DEMO_MENTOR_BASELINES[0] || null);
      setConsent((prev) =>
        prev || {
          id: 'demo-consent-rahul',
          student_id: studentRecord.id,
          participate_checkins: true,
          share_checkins_with_mentor: true,
          share_private_notes: false,
          enable_attendance_indicator: true,
          enable_academic_indicator: true,
          enable_checkin_pattern: true,
          enable_digital_indicator: false,
          preferred_contact_method: 'Campus Email',
          safeguarding_acknowledged: true,
          updated_at: new Date().toISOString(),
        }
      );
      setLoading(false);
      return;
    }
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
    if (!studentRecord || !profile) return;
    if (studentRecord.id.startsWith('demo-')) {
      setRealtimeReady(true);
      return;
    }
    if (!supabase) return;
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
      if (studentRecord.id.startsWith('demo-')) {
        const localEntry: CheckInRow = {
          id: `demo-ci-${Date.now()}`,
          student_id: studentRecord.id,
          mood,
          day_summary: daySummary,
          challenges,
          public_summary: publicSummary.trim() || null,
          private_journal_note: privateJournal.trim() || null,
          language,
          contact_preference: contactPreference,
          request_support: requestSupportFlag,
          shared_with_mentor: shareCheckIn && (consent?.share_checkins_with_mentor ?? true),
          is_demo: true,
          created_at: new Date().toISOString(),
        };
        setCheckIns((prev) => [localEntry, ...prev]);
        setPublicSummary('');
        setPrivateJournal('');
        setChallenges([]);
        setCheckInToast(
          requestSupportFlag || contactPreference === 'Yes, please.'
            ? 'Check-in saved. Your assigned mentor has been notified in real time.'
            : 'Check-in saved to your personal well-being record.'
        );
        return;
      }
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
      if (studentRecord.id.startsWith('demo-')) {
        const code = `SNK-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        const localReq: SupportRequestRow = {
          id: `demo-req-${Date.now()}`,
          student_id: studentRecord.id,
          mentor_id: assignedMentorId,
          category: reqOffice,
          description: reqDesc.trim() || null,
          preferred_method: reqMethod,
          preferred_time: reqTime,
          share_with_mentor: reqShare,
          confirmation_code: code,
          status: 'New',
          created_at: new Date().toISOString(),
        };
        setRequests((prev) => [localReq, ...prev]);
        setReqDesc('');
        setReqToast(`Support request submitted (${code}).`);
        return;
      }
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
    if (studentRecord.id.startsWith('demo-')) {
      setConsent((prev) => (prev ? { ...prev, [key]: value } : prev));
      return;
    }
    try {
      const updated = await updateConsentRecord(studentRecord.id, { [key]: value });
      setConsent(updated);
    } catch {
      // handled gracefully
    }
  };

  const handleSeedSyntheticDemo = async () => {
    if (!studentRecord) return;
    if (studentRecord.id.startsWith('demo-') || !supabase) {
      await loadData();
      return;
    }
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
    if (!profile || !studentRecord) return;
    setSavingProfile(true);
    setProfileToast(null);
    try {
      if (studentRecord.id.startsWith('demo-') || !supabase) {
        setProfileToast('Demo student preferences updated for this session.');
        return;
      }
      await supabase
        .from('profiles')
        .update({
          full_name: editName.trim(),
          phone: editPhone.trim() || null,
          university: editUniversity.trim(),
          department: editDept.trim(),
        })
        .eq('id', profile.id);
      await supabase
        .from('students')
        .update({
          year_of_study: editYear,
          student_code: editStudentCode.trim() || null,
          preferred_language: language,
        })
        .eq('id', studentRecord.id);
      await refreshProfile();
      setUseRahulPersona(false);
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

  const studentInitials = (displayName || 'R')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col text-slate-800">
      <DashboardChrome
        roleLabel="Student Companion"
        headerBgClass="bg-[#204F78]"
        drawerBgClass="bg-[#204F78]"
        navItems={navItems}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        realtimeReady={realtimeReady}
        realtimeLabel="Realtime Live"
        userName={displayName}
        userEmail={displayEmail}
        initials={studentInitials}
        profileDetails={[
          { label: 'Department', value: displayDept },
          { label: 'Year', value: displayYear },
          { label: 'Student ID', value: displayStudentCode },
          { label: 'University', value: displayUniversity },
          { label: 'Phone', value: displayPhone },
          { label: 'Language', value: language },
          { label: 'Mentor', value: assignedMentorName, accent: true },
        ]}
        editProfileLabel="Edit Full Profile"
        onOpenProfileTab={() => setActiveTab('profile')}
        onLogout={() => {
          void signOut().then(() => onGoHome());
        }}
      />

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#204F78]">
              Hello, {displayName}!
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
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >
            {/* OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Vibrant Welcome Banner + Student Context Snapshot */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#204F78] via-[#225E8F] to-[#159A91] text-white p-6 sm:p-7 shadow-lg flex flex-col justify-between gap-5">
                    <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
                    <div className="absolute -left-10 -bottom-14 w-44 h-44 rounded-full bg-[#DFF4EA]/15 blur-2xl pointer-events-none" />

                    <div className="relative z-10">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[#DFF4EA]">
                        <Sparkles className="w-3.5 h-3.5" />
                        Silent Signal Check-in
                      </div>
                      <h2 className="mt-3.5 font-heading text-2xl sm:text-[26px] font-bold leading-snug">
                        How are you feeling today?
                      </h2>
                      <p className="mt-1.5 text-sm text-white/85 max-w-xl leading-relaxed">
                        Share a quick voluntary check-in or reach out to your mentor—you stay in complete control of what is shared.
                      </p>
                    </div>

                    <div className="relative z-10 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveTab('checkin')}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-[#F0F7FA] text-[#204F78] text-sm font-bold shadow-sm transition-all hover:-translate-y-0.5"
                      >
                        Complete Daily Check-in
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('support')}
                        className="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-semibold transition-all"
                      >
                        Request Support
                      </button>
                      {checkIns.length === 0 && requests.length === 0 && (
                        <button
                          type="button"
                          onClick={() => void handleSeedSyntheticDemo()}
                          disabled={seedingDemo}
                          className="px-4 py-2.5 rounded-xl bg-[#DFF4EA]/20 hover:bg-[#DFF4EA]/30 border border-[#DFF4EA]/35 text-[#DFF4EA] text-xs font-semibold transition-colors"
                        >
                          {seedingDemo ? 'Loading Demo...' : 'Load Sample Demo Journey'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col justify-between gap-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Student Context
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('profile')}
                        className="text-xs font-semibold text-[#2879B5] hover:underline"
                      >
                        Edit →
                      </button>
                    </div>
                    <div className="space-y-2.5 text-sm">
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Department</span>
                        <strong className="text-[#204F78] text-right">{displayDept}</strong>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Year</span>
                        <strong className="text-[#204F78]">{displayYear}</strong>
                      </div>
                      <div className="flex items-center justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Student ID</span>
                        <strong className="text-[#204F78]">{displayStudentCode}</strong>
                      </div>
                      <div className="flex items-center justify-between py-1">
                        <span className="text-slate-500">Assigned Mentor</span>
                        <strong className="text-[#159A91] text-right">{assignedMentorName}</strong>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-500">Latest Check-in</span>
                      <MoodBadge mood={checkIns[0]?.mood} />
                    </div>
                  </div>
                </div>

                {/* 4 Colorful Quick Stat Tiles */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      label: 'Check-ins Logged',
                      value: checkIns.length,
                      sub: checkIns[0]?.mood ? `Latest: ${checkIns[0].mood}` : 'Ready when you are',
                      icon: MessageSquareHeart,
                      accent: 'border-t-4 border-t-[#159A91]',
                      iconBg: 'bg-[#DFF4EA] text-[#117A72]',
                      tab: 'checkin' as StudentTab,
                    },
                    {
                      label: 'Routine Rhythm',
                      value: baselineAnalysis.sufficientHistory
                        ? baselineAnalysis.hasMeaningfulShift
                          ? 'Shift Noted'
                          : 'Steady'
                        : 'Building',
                      sub: baselineAnalysis.sufficientHistory
                        ? `${baselineAnalysis.recentAttendance ?? '--'}% recent attendance`
                        : 'Tap for routine trends',
                      icon: Compass,
                      accent: 'border-t-4 border-t-[#2879B5]',
                      iconBg: 'bg-[#E8F2FC] text-[#2879B5]',
                      tab: 'wellbeing' as StudentTab,
                    },
                    {
                      label: 'Support & Referrals',
                      value: requests.length + referrals.length,
                      sub:
                        requests.length + referrals.length > 0
                          ? 'Active care tracking'
                          : 'Explore campus offices',
                      icon: HeartHandshake,
                      accent: 'border-t-4 border-t-[#7C5CBF]',
                      iconBg: 'bg-[#F0E8F8] text-[#6B46C1]',
                      tab: 'support' as StudentTab,
                    },
                    {
                      label: 'Scheduled Sessions',
                      value: effectiveAppointments.length + followUps.length,
                      sub: appointments.length === 0 ? 'Sample preview active' : 'Confirmed calendar',
                      icon: Calendar,
                      accent: 'border-t-4 border-t-[#D97706]',
                      iconBg: 'bg-[#FEF6E6] text-[#B45309]',
                      tab: 'appointments' as StudentTab,
                    },
                  ].map((tile) => {
                    const TileIcon = tile.icon;
                    return (
                      <button
                        key={tile.label}
                        type="button"
                        onClick={() => setActiveTab(tile.tab)}
                        className={`text-left bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all ${tile.accent}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-500">{tile.label}</span>
                          <span
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${tile.iconBg}`}
                          >
                            <TileIcon className="w-4 h-4" />
                          </span>
                        </div>
                        <div className="mt-2 font-heading text-xl sm:text-2xl font-bold text-[#204F78]">
                          {tile.value}
                        </div>
                        <div className="mt-1 text-[11px] text-slate-500 truncate">{tile.sub}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Middle Row: Routine Pulse Chart + Campus Care Quick Hub */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 font-heading font-bold text-lg text-[#204F78]">
                          <TrendingUp className="w-5 h-5 text-[#159A91]" />
                          Personal Baseline Intelligence
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600">{baselineAnalysis.statusMessage}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('wellbeing')}
                        className="px-3.5 py-1.5 rounded-xl bg-[#E8F2FC] hover:bg-[#d7e8fa] text-xs font-semibold text-[#204F78] shrink-0 transition-colors"
                      >
                        Full Routine View →
                      </button>
                    </div>

                    {engagement.length > 0 ? (
                      <div className="h-44 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={engagement}>
                            <defs>
                              <linearGradient id="attFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#159A91" stopOpacity={0.28} />
                                <stop offset="95%" stopColor="#159A91" stopOpacity={0} />
                              </linearGradient>
                              <linearGradient id="acadFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#2879B5" stopOpacity={0.22} />
                                <stop offset="95%" stopColor="#2879B5" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                            <XAxis dataKey="period_label" tick={{ fontSize: 11 }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                            <Tooltip />
                            <Area
                              type="monotone"
                              dataKey="attendance_pct"
                              name="Attendance %"
                              stroke="#159A91"
                              strokeWidth={2.5}
                              fill="url(#attFill)"
                            />
                            <Area
                              type="monotone"
                              dataKey="academic_pct"
                              name="Academic %"
                              stroke="#2879B5"
                              strokeWidth={2}
                              fill="url(#acadFill)"
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-gradient-to-br from-[#F7F9FC] to-[#E8F2FC]/70 border border-[#C3DCF4] p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#204F78]">
                            Private Personal Comparison
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-white text-[11px] font-semibold text-[#159A91] border border-[#B5E5D0]">
                            No Peer Ranking
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2.5 text-center">
                          {[
                            { title: 'Attendance', desc: 'Your weekly rhythm', tint: 'bg-white' },
                            { title: 'Coursework', desc: 'Assignment cadence', tint: 'bg-white' },
                            { title: 'Mentoring', desc: 'Advisor touchpoints', tint: 'bg-white' },
                          ].map((pillar) => (
                            <div
                              key={pillar.title}
                              className={`${pillar.tint} rounded-xl p-3 border border-slate-200/80`}
                            >
                              <div className="text-xs font-bold text-[#204F78]">{pillar.title}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5">{pillar.desc}</div>
                            </div>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-xs text-slate-600">
                            Load sample weeks to preview how SANKETRA detects gentle routine shifts.
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleSeedSyntheticDemo()}
                            disabled={seedingDemo}
                            className="px-3.5 py-1.5 rounded-xl bg-[#204F78] hover:bg-[#193f60] text-white text-xs font-semibold transition-colors"
                          >
                            {seedingDemo ? 'Loading...' : 'Preview 6-Week Routine'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Campus Support Quick Hub */}
                  <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
                    <div>
                      <h3 className="font-heading font-bold text-lg text-[#204F78]">
                        Campus Support Hub
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Reach any support office in one click whenever you want guidance.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        {
                          title: 'Academic Support' as CampusOffice,
                          sub: 'Study & advising',
                          icon: BookOpen,
                          bg: 'bg-[#E8F2FC] hover:bg-[#d8eafb] border-[#C3DCF4] text-[#204F78]',
                        },
                        {
                          title: 'Financial Aid' as CampusOffice,
                          sub: 'Fees & stipends',
                          icon: Wallet,
                          bg: 'bg-[#FEF6E6] hover:bg-[#fdefd1] border-[#F5DDA9] text-[#9A6300]',
                        },
                        {
                          title: 'Counselling & Wellbeing' as CampusOffice,
                          sub: 'Personal care',
                          icon: FileHeart,
                          bg: 'bg-[#F0E8F8] hover:bg-[#e5d8f4] border-[#DEC9F2] text-[#5B3B96]',
                        },
                        {
                          title: 'Student Welfare' as CampusOffice,
                          sub: 'Campus life',
                          icon: HeartHandshake,
                          bg: 'bg-[#DFF4EA] hover:bg-[#ccebdd] border-[#A5DEC4] text-[#117A72]',
                        },
                      ].map((svc) => {
                        const SvcIcon = svc.icon;
                        return (
                          <button
                            key={svc.title}
                            type="button"
                            onClick={() => {
                              setReqOffice(svc.title);
                              setActiveTab('support');
                            }}
                            className={`p-3.5 rounded-2xl border text-left transition-all hover:-translate-y-0.5 ${svc.bg}`}
                          >
                            <SvcIcon className="w-4 h-4 mb-2" />
                            <div className="text-xs font-bold leading-snug">{svc.title}</div>
                            <div className="text-[11px] opacity-80 mt-0.5">{svc.sub}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Recent Support & Appointments Snapshot */}
                <div className="grid sm:grid-cols-2 gap-5">
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading font-bold text-base text-[#204F78]">
                        Active Support & Referrals
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('support')}
                        className="text-xs font-semibold text-[#2879B5] hover:underline"
                      >
                        Manage →
                      </button>
                    </div>
                    {requests.length === 0 && referrals.length === 0 ? (
                      <div className="mt-4 p-4 rounded-xl bg-[#F7F9FC] border border-dashed border-slate-200 text-xs text-slate-600 flex items-center justify-between gap-3">
                        <span>No active requests right now. Reach out anytime you need support.</span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('support')}
                          className="px-3 py-1.5 rounded-lg bg-[#159A91] text-white font-semibold shrink-0"
                        >
                          Request
                        </button>
                      </div>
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
                          className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200 border-l-4 border-l-[#159A91] space-y-2"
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
                          {ci.challenges.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {ci.challenges.map((ch) => (
                                <span
                                  key={ch}
                                  className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] text-slate-600"
                                >
                                  {ch}
                                </span>
                              ))}
                            </div>
                          )}
                          {ci.public_summary && (
                            <p className="text-xs text-slate-700 italic bg-white p-2.5 rounded-lg border border-slate-100">
                              “{ci.public_summary}”
                            </p>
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
                  {CAMPUS_OFFICES.map((office, idx) => {
                    const Icon = office.icon;
                    const selected = reqOffice === office.title;
                    const iconStyles = [
                      'bg-[#E8F2FC] text-[#2879B5]',
                      'bg-[#FEF6E6] text-[#B45309]',
                      'bg-[#F0E8F8] text-[#6B46C1]',
                      'bg-[#DFF4EA] text-[#117A72]',
                    ][idx % 4];
                    return (
                      <div
                        key={office.title}
                        className={`bg-white rounded-2xl p-5 border shadow-sm flex flex-col justify-between gap-4 transition-all ${
                          selected
                            ? 'border-[#159A91] ring-2 ring-[#159A91]/25 shadow-md'
                            : 'border-slate-200 hover:shadow-md'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconStyles}`}
                            >
                              <Icon className="w-5 h-5" />
                            </div>
                            {selected && (
                              <span className="px-2 py-0.5 rounded-full bg-[#DFF4EA] text-[#117A72] text-[10px] font-bold">
                                Selected
                              </span>
                            )}
                          </div>
                          <h3 className="mt-3 font-heading font-bold text-base text-[#204F78]">
                            {office.title}
                          </h3>
                          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                            {office.desc}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReqOffice(office.title)}
                          className={`w-full py-2 rounded-xl text-xs font-semibold border transition-colors ${
                            selected
                              ? 'bg-[#159A91] text-white border-[#159A91]'
                              : 'bg-[#F7F9FC] hover:bg-[#DFF4EA] text-[#204F78] border-slate-200'
                          }`}
                        >
                          {selected ? 'Selected for Request ✓' : 'Select Office'}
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
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-[#204F78]">
                      Scheduled Appointments
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Upcoming 1-on-1 conversations with {assignedMentorName} and campus support offices
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {appointments.length === 0 && (
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#F0E8F8] text-[#204F78]">
                        Judge Showcase Preview
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('support')}
                      className="px-3.5 py-1.5 rounded-xl bg-[#E8F2FC] hover:bg-[#d7e8fa] text-[#204F78] text-xs font-semibold transition-colors"
                    >
                      Request Earlier Slot →
                    </button>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  {effectiveAppointments.map((apt) => {
                    const d = new Date(apt.scheduled_date);
                    const monthLabel = Number.isNaN(d.getTime())
                      ? 'DEC'
                      : d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
                    const dayLabel = Number.isNaN(d.getTime())
                      ? apt.scheduled_date.slice(-2)
                      : String(d.getDate()).padStart(2, '0');
                    return (
                      <div
                        key={apt.id}
                        className="p-5 rounded-2xl bg-[#F7F9FC] border border-slate-200/90 hover:shadow-md transition-all flex items-start gap-4"
                      >
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#204F78] to-[#159A91] text-white flex flex-col items-center justify-center shrink-0 shadow-sm">
                          <span className="text-[10px] font-bold tracking-wider text-[#DFF4EA]">
                            {monthLabel}
                          </span>
                          <span className="font-heading text-lg font-extrabold leading-none mt-0.5">
                            {dayLabel}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-heading font-bold text-sm text-[#204F78]">
                              {apt.scheduled_time}
                            </span>
                            <StatusBadge status={apt.status} />
                          </div>
                          <div className="text-xs font-medium text-[#159A91]">
                            {apt.location_or_mode}
                          </div>
                          {apt.notes && (
                            <p className="text-xs text-slate-600 leading-relaxed">{apt.notes}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* NOTIFICATIONS */}
            {activeTab === 'notifications' && (
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-[#204F78]">Notifications</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Real-time check-in confirmations, mentor outreach, and appointment reminders
                    </p>
                  </div>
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
                      type="button"
                      onClick={() => void handleMarkRead(n)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 hover:shadow-sm ${
                        n.is_read
                          ? 'bg-white border-slate-200'
                          : 'bg-[#E8F2FC]/70 border-[#2879B5]/40 border-l-4 border-l-[#159A91]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            n.is_read
                              ? 'bg-slate-100 text-slate-500'
                              : 'bg-[#DFF4EA] text-[#117A72]'
                          }`}
                        >
                          <Bell className="w-4 h-4" />
                        </span>
                        <div>
                          <div className="font-semibold text-sm text-[#204F78]">{n.title}</div>
                          <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                        </div>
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
                            role="switch"
                            aria-checked={val}
                            aria-label={`${item.label} toggle`}
                            onClick={() => void handleToggleConsent(item.key, !val)}
                            className="inline-flex items-center gap-2.5 shrink-0 focus:outline-none group"
                          >
                            <span
                              className={`text-xs font-semibold ${
                                val ? 'text-[#117A72]' : 'text-slate-500'
                              }`}
                            >
                              {val ? 'On' : 'Off'}
                            </span>
                            <span
                              className={`relative inline-flex h-7 w-12 items-center rounded-full p-0.5 transition-colors duration-200 ${
                                val ? 'bg-[#159A91]' : 'bg-slate-300'
                              }`}
                            >
                              <span
                                className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                  val ? 'translate-x-5' : 'translate-x-0'
                                }`}
                              />
                            </span>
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
              <div className="grid lg:grid-cols-12 gap-6">
                {/* Left Student Profile Card */}
                <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="bg-gradient-to-br from-[#204F78] via-[#225E8F] to-[#159A91] p-6 text-white">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-white/20 border border-white/30 text-white font-heading font-bold text-xl flex items-center justify-center shrink-0 shadow-inner">
                          {studentInitials || <User className="w-7 h-7" />}
                        </div>
                        <div className="min-w-0">
                          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10px] font-bold uppercase tracking-wider text-[#DFF4EA]">
                            <ShieldCheck className="w-3 h-3" />
                            Student Account
                          </div>
                          <h2 className="mt-1.5 font-heading text-xl font-bold truncate">
                            {displayName}
                          </h2>
                          <p className="text-xs text-white/80 truncate">{displayEmail}</p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="px-2.5 py-1 rounded-lg bg-white/15 font-semibold">
                          ID: {displayStudentCode}
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-[#DFF4EA] text-[#117A72] font-bold">
                          {consent?.share_checkins_with_mentor
                            ? 'Mentor Sharing Active'
                            : 'Private Mode'}
                        </span>
                      </div>
                    </div>

                    <div className="p-6 space-y-3 text-xs text-slate-600">
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <Building2 className="w-3.5 h-3.5 text-[#2879B5]" />
                          University
                        </span>
                        <strong className="text-[#204F78] text-right max-w-[180px] truncate">
                          {displayUniversity}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <GraduationCap className="w-3.5 h-3.5 text-[#2879B5]" />
                          Department
                        </span>
                        <strong className="text-[#204F78]">{displayDept}</strong>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <Calendar className="w-3.5 h-3.5 text-[#159A91]" />
                          Year of Study
                        </span>
                        <strong className="text-[#204F78]">{displayYear}</strong>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <Phone className="w-3.5 h-3.5 text-[#159A91]" />
                          Phone Number
                        </span>
                        <strong className="text-[#204F78]">{displayPhone}</strong>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <Globe className="w-3.5 h-3.5 text-[#2879B5]" />
                          Preferred Language
                        </span>
                        <strong className="text-[#204F78]">{language}</strong>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <HeartHandshake className="w-3.5 h-3.5 text-[#159A91]" />
                          Assigned Mentor
                        </span>
                        <strong className="text-[#159A91]">{assignedMentorName}</strong>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <Mail className="w-3.5 h-3.5 text-[#204F78]" />
                          Member Since
                        </span>
                        <strong className="text-[#204F78]">
                          {profile?.created_at
                            ? new Date(profile.created_at).toLocaleDateString()
                            : '2026'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 pb-6 space-y-3">
                    <div className="grid grid-cols-3 gap-2 text-center bg-[#F7F9FC] p-3 rounded-2xl border border-slate-200/80">
                      <div>
                        <div className="font-heading text-lg font-bold text-[#204F78]">
                          {checkIns.length}
                        </div>
                        <div className="text-[11px] text-slate-500">Check-ins</div>
                      </div>
                      <div className="border-x border-slate-200">
                        <div className="font-heading text-lg font-bold text-[#159A91]">
                          {requests.length}
                        </div>
                        <div className="text-[11px] text-slate-500">Requests</div>
                      </div>
                      <div>
                        <div className="font-heading text-lg font-bold text-[#2879B5]">
                          {effectiveAppointments.length}
                        </div>
                        <div className="text-[11px] text-slate-500">Meetings</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('privacy')}
                      className="w-full py-2.5 rounded-xl bg-[#E8F2FC] hover:bg-[#d7e8fa] text-[#204F78] text-xs font-semibold transition-colors"
                    >
                      Manage Privacy & Consent Settings →
                    </button>
                  </div>
                </div>

                {/* Right Edit Student Details Form */}
                <form
                  onSubmit={handleSaveProfile}
                  className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-heading text-xl font-bold text-[#204F78]">
                        Update Student Details
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Keep your academic context and check-in preferences up to date.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setUseRahulPersona((p) => !p)}
                      className="px-3 py-1.5 rounded-xl bg-[#F0E8F8] hover:bg-[#e5d8f3] text-[#204F78] text-xs font-semibold transition-colors"
                    >
                      {useRahulPersona
                        ? 'Showing Rahul Story · Switch to My Account'
                        : 'Switch Back to Rahul Story'}
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Full Name
                      </label>
                      <input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Registered Email (Verified)
                      </label>
                      <input
                        value={profile?.email || ''}
                        disabled
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Phone Number
                      </label>
                      <input
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        placeholder="+91..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Student ID
                      </label>
                      <input
                        value={editStudentCode}
                        onChange={(e) => setEditStudentCode(e.target.value)}
                        placeholder="STU2026-001"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        University
                      </label>
                      <input
                        value={editUniversity}
                        onChange={(e) => setEditUniversity(e.target.value)}
                        placeholder="University name"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Department
                      </label>
                      <input
                        value={editDept}
                        onChange={(e) => setEditDept(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Year of Study
                      </label>
                      <select
                        value={editYear}
                        onChange={(e) => setEditYear(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                      >
                        <option>First Year</option>
                        <option>Second Year</option>
                        <option>Third Year</option>
                        <option>Fourth Year</option>
                        <option>Postgraduate</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Preferred Check-in Language
                      </label>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2879B5]"
                      >
                        {Object.keys(LANGUAGE_PROMPTS).map((lang) => (
                          <option key={lang}>{lang}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {profileToast && (
                    <div className="p-3 rounded-xl bg-[#DFF4EA] border border-[#A5DEC4] text-[#117A72] text-xs font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {profileToast}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-6 py-2.5 rounded-xl bg-[#204F78] hover:bg-[#193f60] disabled:opacity-60 text-white text-sm font-semibold transition-colors shadow-sm"
                  >
                    {savingProfile ? 'Saving...' : 'Save Student Profile'}
                  </button>
                </form>
              </div>
            )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>
    </div>
  );
};
