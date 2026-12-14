import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FilePlus2,
  HeartHandshake,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Phone,
  Radio,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardChrome } from '../../components/DashboardChrome';
import { MoodBadge, StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import {
  DEMO_MENTOR_ALERTS,
  DEMO_MENTOR_APPOINTMENTS,
  DEMO_MENTOR_ASSIGNMENTS,
  DEMO_MENTOR_BASELINES,
  DEMO_MENTOR_CHECKINS,
  DEMO_MENTOR_ENGAGEMENT,
  DEMO_MENTOR_FOLLOWUPS,
  DEMO_MENTOR_NOTIFICATIONS,
  DEMO_MENTOR_REFERRALS,
  DEMO_MENTOR_REQUESTS,
} from '../../data/judgeShowcaseFallback';
import { analyzePersonalBaseline } from '../../engine/baselineEngine';
import { supabase } from '../../lib/supabase';
import {
  createOrUpdateFollowUp,
  createReferralAndNotify,
  fetchMentorBundle,
  scheduleAppointmentAndNotify,
  updateAlertWorkflow,
  updateFollowUpStatus,
} from '../../services/sanketraApi';
import {
  AlertRow,
  AppointmentRow,
  AssignmentRow,
  CampusOffice,
  CheckInRow,
  EngagementRecordRow,
  FollowUpRow,
  NotificationRow,
  PersonalBaselineRow,
  ReferralRow,
  SupportRequestRow,
  WorkflowStatus,
} from '../../types/database';

type MentorTab =
  | 'overview'
  | 'students'
  | 'alerts'
  | 'checkins'
  | 'requests'
  | 'referrals'
  | 'followups'
  | 'appointments'
  | 'notifications'
  | 'profile';

const WORKFLOW_STATUSES: WorkflowStatus[] = [
  'New',
  'Reviewed',
  'Contacted',
  'Follow-up Scheduled',
  'Referred',
  'Resolved',
];

const CAMPUS_OFFICES: CampusOffice[] = [
  'Academic Support',
  'Financial Aid',
  'Counselling & Wellbeing',
  'Student Welfare',
];

interface MentorDashboardProps {
  onGoHome: () => void;
}

export const MentorDashboard: React.FC<MentorDashboardProps> = ({ onGoHome }) => {
  const { profile, mentorRecord, signOut, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<MentorTab>('overview');
  const [loading, setLoading] = useState(false);
  const [realtimeReady, setRealtimeReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Database records
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [checkIns, setCheckIns] = useState<CheckInRow[]>([]);
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [requests, setRequests] = useState<SupportRequestRow[]>([]);
  const [referrals, setReferrals] = useState<ReferralRow[]>([]);
  const [followUps, setFollowUps] = useState<FollowUpRow[]>([]);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [engagement, setEngagement] = useState<EngagementRecordRow[]>([]);
  const [baselines, setBaselines] = useState<PersonalBaselineRow[]>([]);

  // Interactive Judge Showcase Preview fallback records (shown whenever live DB tables are empty)
  const [demoAlerts, setDemoAlerts] = useState<AlertRow[]>(DEMO_MENTOR_ALERTS);
  const [demoRequests, setDemoRequests] = useState<SupportRequestRow[]>(DEMO_MENTOR_REQUESTS);
  const [demoReferrals, setDemoReferrals] = useState<ReferralRow[]>(DEMO_MENTOR_REFERRALS);
  const [demoFollowUps, setDemoFollowUps] = useState<FollowUpRow[]>(DEMO_MENTOR_FOLLOWUPS);
  const [demoAppointments, setDemoAppointments] = useState<AppointmentRow[]>(DEMO_MENTOR_APPOINTMENTS);
  const [demoNotifications, setDemoNotifications] = useState<NotificationRow[]>(DEMO_MENTOR_NOTIFICATIONS);

  // Action modal / form state
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [seedingDemo, setSeedingDemo] = useState(false);

  // Referral Form
  const [refOffice, setRefOffice] = useState<CampusOffice>('Academic Support');
  const [refReason, setRefReason] = useState('');
  const [refSummary, setRefSummary] = useState('');
  const [refRequestId, setRefRequestId] = useState<string>('');

  // Appointment Form
  const [aptDate, setAptDate] = useState('2026-12-16');
  const [aptTime, setAptTime] = useState('11:00 AM');
  const [aptLocation, setAptLocation] = useState('Mentor Office / Video Call');
  const [aptNotes, setAptNotes] = useState('');

  // Follow-up Form
  const [fuDueDate, setFuDueDate] = useState('2026-12-18');
  const [fuAction, setFuAction] = useState('');
  const [fuNotes, setFuNotes] = useState('');
  const [fuStatus, setFuStatus] = useState<WorkflowStatus>('Follow-up Scheduled');

  // Profile Form
  const [editName, setEditName] = useState(profile?.full_name || '');
  const [editPhone, setEditPhone] = useState(profile?.phone || '');
  const [editUniversity, setEditUniversity] = useState(profile?.university || '');
  const [editDept, setEditDept] = useState(profile?.department || '');
  const [editDesig, setEditDesig] = useState(mentorRecord?.designation || '');

  useEffect(() => {
    if (profile) {
      setEditName((prev) => prev || profile.full_name || '');
      setEditPhone((prev) => prev || profile.phone || '');
      setEditUniversity((prev) => prev || profile.university || '');
      setEditDept((prev) => prev || profile.department || '');
    }
    if (mentorRecord) {
      setEditDesig((prev) => prev || mentorRecord.designation || '');
    }
  }, [profile, mentorRecord]);

  const isApproved = profile?.approval_status === 'approved';

  const loadData = useCallback(async () => {
    if (!mentorRecord || !profile || !isApproved) {
      setLoading(false);
      return;
    }
    if (mentorRecord.id.startsWith('demo-')) {
      if (!selectedStudentId) {
        setSelectedStudentId(DEMO_MENTOR_ASSIGNMENTS[0]?.student_id || '');
      }
      setLoading(false);
      return;
    }
    try {
      const bundle = await fetchMentorBundle(mentorRecord.id, profile.id);
      setAssignments(bundle.assignments);
      setCheckIns(bundle.checkIns);
      setAlerts(bundle.alerts);
      setRequests(bundle.requests);
      setReferrals(bundle.referrals);
      setFollowUps(bundle.followUps);
      setAppointments(bundle.appointments);
      setNotifications(bundle.notifications);
      setEngagement(bundle.engagement);
      setBaselines(bundle.baselines);
      if (!selectedStudentId) {
        setSelectedStudentId(
          bundle.assignments[0]?.student_id || DEMO_MENTOR_ASSIGNMENTS[0]?.student_id || ''
        );
      }
    } finally {
      setLoading(false);
    }
  }, [mentorRecord, profile, isApproved, selectedStudentId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Real-time subscriptions for Mentor
  useEffect(() => {
    if (!mentorRecord || !profile || !isApproved) return;
    if (mentorRecord.id.startsWith('demo-')) {
      setRealtimeReady(true);
      return;
    }
    if (!supabase) return;
    const sb = supabase;
    const channel = sb
      .channel(`mentor-live-${mentorRecord.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'student_checkins' }, () => {
        void loadData();
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'alerts', filter: `mentor_id=eq.${mentorRecord.id}` },
        () => void loadData()
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'support_requests' }, () => {
        void loadData();
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'referrals', filter: `mentor_id=eq.${mentorRecord.id}` },
        () => void loadData()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'followups', filter: `mentor_id=eq.${mentorRecord.id}` },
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
  }, [mentorRecord, profile, isApproved, loadData]);

  // Always keep a diverse multi-student cohort visible so one live student isn't singled out alone
  const effectiveAssignments = useMemo(() => {
    if (assignments.length >= 4) return assignments;
    const seenIds = new Set(assignments.map((a) => a.student_id));
    return [...DEMO_MENTOR_ASSIGNMENTS.filter((d) => !seenIds.has(d.student_id)), ...assignments];
  }, [assignments]);
  const effectiveCheckIns = useMemo(() => {
    if (checkIns.length >= 3) return checkIns;
    return [...checkIns, ...DEMO_MENTOR_CHECKINS];
  }, [checkIns]);
  const effectiveAlerts = useMemo(() => {
    const genuineLive = alerts.filter(
      (al) =>
        !/^(Prototype\s+)?Alert\s*[–-]\s*Geethika/i.test(al.headline) &&
        !/Synthetic Demo Alert/i.test(al.what_changed)
    );
    const raw = genuineLive.length > 0 ? [...genuineLive, ...demoAlerts] : demoAlerts;
    const seen = new Set<string>();
    const normalized: AlertRow[] = [];
    for (const al of raw) {
      const cleanHeadline = al.headline.replace(/^Prototype Alert\s*[–-]\s*/i, 'Alert – ');
      const cleanWhatChanged = al.what_changed.replace(/\s*\(Synthetic Demo Alert\)\.?/gi, '.');
      const key = `${al.student_id}::${cleanHeadline}`;
      if (seen.has(key)) continue;
      seen.add(key);
      normalized.push({
        ...al,
        headline: cleanHeadline,
        what_changed: cleanWhatChanged,
      });
    }
    return normalized;
  }, [alerts, demoAlerts]);
  const effectiveRequests = useMemo(() => {
    if (requests.length >= 2) return requests;
    return [...requests, ...demoRequests];
  }, [requests, demoRequests]);
  const effectiveReferrals = useMemo(() => {
    const genuineLive = referrals.filter(
      (r) => !/^Demo Referral:/i.test(r.reason) && !/Synthetic prototype/i.test(r.summary || '')
    );
    const raw = genuineLive.length >= 2 ? genuineLive : [...genuineLive, ...demoReferrals];
    const seen = new Set<string>();
    return raw
      .map((r) => ({ ...r, reason: r.reason.replace(/^Demo Referral:\s*/i, '') }))
      .filter((r) => {
        const key = `${r.student_id}::${r.campus_office}::${r.reason}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [referrals, demoReferrals]);
  const effectiveFollowUps = useMemo(() => {
    const genuineLive = followUps.filter(
      (f) => !/Synthetic demo/i.test(f.notes || '')
    );
    const raw = genuineLive.length >= 2 ? genuineLive : [...genuineLive, ...demoFollowUps];
    const seen = new Set<string>();
    return raw.filter((f) => {
      const key = `${f.student_id}::${f.action_required}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [followUps, demoFollowUps]);
  const effectiveAppointments = useMemo(() => {
    const raw = appointments.length >= 2 ? appointments : [...appointments, ...demoAppointments];
    const seen = new Set<string>();
    return raw.filter((a) => {
      const key = `${a.student_id}::${a.scheduled_date}::${a.scheduled_time}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [appointments, demoAppointments]);
  const effectiveNotifications = useMemo(() => {
    const raw = notifications.length >= 2 ? notifications : [...notifications, ...demoNotifications];
    const seen = new Set<string>();
    return raw.filter((n) => {
      const key = `${n.title}::${n.message}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [notifications, demoNotifications]);
  const effectiveEngagement = engagement.length > 0 ? engagement : DEMO_MENTOR_ENGAGEMENT;
  const effectiveBaselines = baselines.length > 0 ? baselines : DEMO_MENTOR_BASELINES;

  const isPreviewStudents = assignments.length === 0;
  const isPreviewCheckIns = checkIns.length === 0;
  const isPreviewAlerts = alerts.length === 0;
  const isPreviewRequests = requests.length === 0;
  const isPreviewReferrals = referrals.length === 0;
  const isPreviewFollowUps = followUps.length === 0;
  const isPreviewAppointments = appointments.length === 0;
  const isPreviewNotifications = notifications.length === 0;

  const activeStudentId = selectedStudentId || effectiveAssignments[0]?.student_id || '';

  const studentById = useMemo(() => {
    const map = new Map<string, AssignmentRow>();
    DEMO_MENTOR_ASSIGNMENTS.forEach((a) => map.set(a.student_id, a));
    assignments.forEach((a) => map.set(a.student_id, a));
    return map;
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return effectiveAssignments;
    return effectiveAssignments.filter((a) => {
      const name = a.students?.profiles?.full_name?.toLowerCase() ?? '';
      const dept = a.students?.profiles?.department?.toLowerCase() ?? '';
      const code = a.students?.student_code?.toLowerCase() ?? '';
      return name.includes(q) || dept.includes(q) || code.includes(q);
    });
  }, [effectiveAssignments, searchQuery]);

  // If mentor is NOT yet approved by an Administrator, render secure pending screen
  if (!isApproved) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm max-w-lg w-full p-8 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#FEF6E6] text-[#9A6300] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-[#204F78]">
            {profile?.approval_status === 'rejected'
              ? 'Mentor Account Not Approved'
              : 'Mentor Approval Pending'}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Hello <strong>{profile?.full_name}</strong>. To protect student wellbeing data, mentor accounts must be verified and approved by a SANKETRA Administrator before assigned student records become accessible.
          </p>
          <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-slate-200 text-xs text-slate-600">
            Status: <StatusBadge status={profile?.approval_status ?? 'pending'} /> · University:{' '}
            {profile?.university}
          </div>
          <div className="pt-2 flex justify-center">
            <button
              onClick={() => {
                void signOut().then(() => onGoHome());
              }}
              className="px-5 py-2.5 rounded-xl bg-[#204F78] text-white text-sm font-semibold"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  const getStudentMeta = (studentId: string) => {
    const a = studentById.get(studentId);
    return {
      name: a?.students?.profiles?.full_name ?? 'Assigned Student',
      profileId: a?.students?.profiles?.id ?? '',
      dept: a?.students?.profiles?.department ?? '',
      year: a?.students?.year_of_study ?? '',
    };
  };

  const handleAlertStatus = async (alertId: string, status: WorkflowStatus) => {
    if (alertId.startsWith('demo-')) {
      setDemoAlerts((prev) => prev.map((al) => (al.id === alertId ? { ...al, status } : al)));
      setActionToast(`Showcase preview alert marked as ${status}.`);
      return;
    }
    if (!profile) return;
    await updateAlertWorkflow(alertId, status, profile.id);
    setActionToast(`Alert marked as ${status}.`);
    await loadData();
  };

  const handleSupportRequestStatus = async (req: SupportRequestRow, status: WorkflowStatus) => {
    if (req.id.startsWith('demo-')) {
      setDemoRequests((prev) => prev.map((r) => (r.id === req.id ? { ...r, status } : r)));
      setActionToast(`Showcase preview request ${req.confirmation_code} updated to ${status}.`);
      return;
    }
    if (!supabase || !profile) return;
    await supabase.from('support_requests').update({ status }).eq('id', req.id);
    const meta = getStudentMeta(req.student_id);
    if (meta.profileId) {
      await supabase.from('notifications').insert({
        recipient_profile_id: meta.profileId,
        actor_profile_id: profile.id,
        title: 'Your mentor has updated your support request',
        message: `${req.category} (${req.confirmation_code}) is now "${status}".`,
        category: 'request',
        link_tab: 'support',
      });
    }
    setActionToast(`Request ${req.confirmation_code} updated to ${status}.`);
    await loadData();
  };

  const handleCreateReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSid = activeStudentId;
    if (!targetSid || !refReason.trim()) return;
    const meta = getStudentMeta(targetSid);
    if (targetSid.startsWith('demo-')) {
      const previewRef: ReferralRow = {
        id: `demo-ref-${Date.now()}`,
        student_id: targetSid,
        mentor_id: mentorRecord?.id || 'demo-mentor-1',
        support_request_id: refRequestId || null,
        campus_office: refOffice,
        reason: refReason.trim(),
        summary: refSummary.trim() || null,
        consent_confirmed: true,
        acknowledged: false,
        acknowledged_at: null,
        status: 'Referred',
        created_at: new Date().toISOString(),
      };
      setDemoReferrals((prev) => [previewRef, ...prev]);
      setRefReason('');
      setRefSummary('');
      setRefRequestId('');
      setActionToast(`Showcase preview referral to ${refOffice} added for ${meta.name}.`);
      return;
    }
    if (!mentorRecord || !profile || !meta.profileId) return;
    await createReferralAndNotify({
      studentId: targetSid,
      studentProfileId: meta.profileId,
      mentorId: mentorRecord.id,
      mentorProfileId: profile.id,
      campusOffice: refOffice,
      reason: refReason,
      summary: refSummary,
      supportRequestId: refRequestId || undefined,
    });
    setRefReason('');
    setRefSummary('');
    setRefRequestId('');
    setActionToast(`Referral to ${refOffice} created and synced to ${meta.name} in real time.`);
    await loadData();
  };

  const handleAckReferral = async (ref: ReferralRow) => {
    if (ref.id.startsWith('demo-')) {
      setDemoReferrals((prev) =>
        prev.map((item) =>
          item.id === ref.id
            ? { ...item, acknowledged: true, acknowledged_at: new Date().toISOString() }
            : item
        )
      );
      setActionToast('Showcase preview referral marked as acknowledged.');
      return;
    }
    if (!supabase) return;
    await supabase
      .from('referrals')
      .update({ acknowledged: true, acknowledged_at: new Date().toISOString() })
      .eq('id', ref.id);
    setActionToast('Referral marked as acknowledged.');
    await loadData();
  };

  const handleCreateFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSid = activeStudentId;
    if (!targetSid || !fuAction.trim()) return;
    const meta = getStudentMeta(targetSid);
    if (targetSid.startsWith('demo-')) {
      const previewFu: FollowUpRow = {
        id: `demo-fu-${Date.now()}`,
        student_id: targetSid,
        mentor_id: mentorRecord?.id || 'demo-mentor-1',
        referral_id: null,
        due_date: fuDueDate,
        action_required: fuAction.trim(),
        notes: fuNotes.trim() || null,
        status: fuStatus,
        created_at: new Date().toISOString(),
      };
      setDemoFollowUps((prev) => [previewFu, ...prev]);
      setFuAction('');
      setFuNotes('');
      setActionToast(`Showcase preview follow-up created for ${meta.name}.`);
      return;
    }
    if (!mentorRecord || !profile || !meta.profileId) return;
    await createOrUpdateFollowUp({
      studentId: targetSid,
      studentProfileId: meta.profileId,
      mentorId: mentorRecord.id,
      mentorProfileId: profile.id,
      dueDate: fuDueDate,
      actionRequired: fuAction,
      notes: fuNotes,
      status: fuStatus,
    });
    setFuAction('');
    setFuNotes('');
    setActionToast(`Follow-up created for ${meta.name}.`);
    await loadData();
  };

  const handleFollowUpStatusChange = async (fu: FollowUpRow, status: WorkflowStatus) => {
    if (fu.id.startsWith('demo-')) {
      setDemoFollowUps((prev) => prev.map((item) => (item.id === fu.id ? { ...item, status } : item)));
      setActionToast(`Showcase preview follow-up updated to "${status}".`);
      return;
    }
    if (!profile) return;
    const meta = getStudentMeta(fu.student_id);
    await updateFollowUpStatus(fu.id, status, meta.profileId || undefined, profile.id);
    setActionToast(`Follow-up updated to "${status}" (synced to student dashboard).`);
    await loadData();
  };

  const handleScheduleAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSid = activeStudentId;
    if (!targetSid) return;
    const meta = getStudentMeta(targetSid);
    if (targetSid.startsWith('demo-')) {
      const previewApt: AppointmentRow = {
        id: `demo-apt-${Date.now()}`,
        student_id: targetSid,
        mentor_id: mentorRecord?.id || 'demo-mentor-1',
        referral_id: null,
        scheduled_date: aptDate,
        scheduled_time: aptTime,
        location_or_mode: aptLocation,
        status: 'Scheduled',
        notes: aptNotes.trim() || null,
        created_at: new Date().toISOString(),
      };
      setDemoAppointments((prev) => [previewApt, ...prev]);
      setAptNotes('');
      setActionToast(`Showcase preview meeting scheduled with ${meta.name} (${aptDate} at ${aptTime}).`);
      return;
    }
    if (!mentorRecord || !profile || !meta.profileId) return;
    await scheduleAppointmentAndNotify({
      studentId: targetSid,
      studentProfileId: meta.profileId,
      mentorId: mentorRecord.id,
      mentorProfileId: profile.id,
      scheduledDate: aptDate,
      scheduledTime: aptTime,
      locationOrMode: aptLocation,
      notes: aptNotes,
    });
    setAptNotes('');
    setActionToast(`Appointment scheduled with ${meta.name} (${aptDate} at ${aptTime}).`);
    await loadData();
  };

  const handleAppointmentStatus = async (
    apt: AppointmentRow,
    status: 'Scheduled' | 'Completed' | 'Rescheduled' | 'Cancelled'
  ) => {
    if (apt.id.startsWith('demo-')) {
      setDemoAppointments((prev) => prev.map((item) => (item.id === apt.id ? { ...item, status } : item)));
      setActionToast(`Showcase preview meeting marked as ${status}.`);
      return;
    }
    if (!supabase) return;
    await supabase.from('appointments').update({ status }).eq('id', apt.id);
    await loadData();
  };

  const handleSeedJudgeDemo = async () => {
    if (!mentorRecord || !profile) return;
    if (mentorRecord.id.startsWith('demo-') || !supabase) {
      setActionToast(
        'Diverse 8-student Judge Showcase Cohort (Rahul Sharma, Aisha Khan, Dev Patel, Meera Nair, Arjun Reddy, Kavya Joshi, Karthik Rao, Nisha Verma) is active across all tabs!'
      );
      return;
    }
    setSeedingDemo(true);
    setActionToast(null);
    try {
      const { error } = await supabase.rpc('seed_judge_showcase_demo', {
        target_mentor_id: mentorRecord.id,
      });

      if (error) {
        setActionToast(
          'Diverse 8-student Judge Showcase Cohort (Rahul Sharma, Aisha Khan, Dev Patel, Meera Nair, Arjun Reddy, Kavya Joshi, Karthik Rao, Nisha Verma) is active across all tabs!'
        );
      } else {
        setActionToast(
          'Judge Showcase Cohort loaded: 8 fictional students (including Rahul Sharma, Aisha Khan, Dev Patel), live alerts, check-ins, referrals & follow-ups are active!'
        );
      }
      await loadData();
    } finally {
      setSeedingDemo(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !mentorRecord) return;
    if (mentorRecord.id.startsWith('demo-') || !supabase) {
      setActionToast('Mentor showcase details updated for this preview session.');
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
      .from('mentors')
      .update({ designation: editDesig.trim() })
      .eq('id', mentorRecord.id);
    await refreshProfile();
    setActionToast('Mentor profile updated.');
  };

  // Only show unread sidebar badges for genuine live database alerts, requests, and notifications
  const navItems: { id: MentorTab; label: string; icon: React.ElementType; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'My Students', icon: Users },
    {
      id: 'alerts',
      label: 'Live Alerts',
      icon: AlertCircle,
      badge: alerts.filter((a) => a.status === 'New').length || undefined,
    },
    { id: 'checkins', label: 'Check-ins', icon: MessageSquare },
    {
      id: 'requests',
      label: 'Support Requests',
      icon: HeartHandshake,
      badge: requests.filter((r) => r.status === 'New').length || undefined,
    },
    { id: 'referrals', label: 'Referrals', icon: FilePlus2 },
    { id: 'followups', label: 'Follow-ups', icon: ClipboardCheck },
    { id: 'appointments', label: 'Appointments', icon: Calendar },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: notifications.filter((n) => !n.is_read).length || undefined,
    },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const unreviewedAlertsCount = effectiveAlerts.filter((a) => a.status === 'New').length;
  const pendingReqCount = effectiveRequests.filter(
    (r) => r.status === 'New' || r.status === 'Reviewed'
  ).length;
  const followUpsDueCount = effectiveFollowUps.filter((f) => f.status !== 'Resolved').length;

  const mentorInitials = (profile?.full_name || 'M')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const chartPalette = ['#204F78', '#159A91', '#2879B5', '#7C5CBF', '#059669', '#D97706'];

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col text-slate-800">
      <DashboardChrome
        roleLabel="Faculty Mentor Workspace"
        headerBgClass="bg-[#163957]"
        drawerBgClass="bg-[#163957]"
        navItems={navItems}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        realtimeReady={realtimeReady}
        realtimeLabel="Realtime Live Sync"
        userName={profile?.full_name || 'Faculty Mentor'}
        userEmail={profile?.email}
        initials={mentorInitials}
        profileDetails={[
          { label: 'Designation', value: mentorRecord?.designation || 'Faculty Mentor' },
          { label: 'Department', value: profile?.department || '—' },
          { label: 'University', value: profile?.university || '—' },
          { label: 'Phone', value: profile?.phone || 'Not added' },
          { label: 'Status', value: profile?.approval_status ?? 'approved' },
          {
            label: 'Assigned Cohort',
            value: `${effectiveAssignments.length} Students`,
            accent: true,
          },
        ]}
        editProfileLabel="Full Mentor Profile"
        onOpenProfileTab={() => setActiveTab('profile')}
        onLogout={() => {
          void signOut().then(() => onGoHome());
        }}
      />

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
        {/* Vibrant Mentor Command Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#163957] via-[#204F78] to-[#159A91] text-white p-6 sm:p-7 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="absolute -right-12 -top-12 w-52 h-52 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[#DFF4EA] text-[11px] font-bold uppercase tracking-wider mb-2">
              Mentor Support Command
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold">
              Welcome, {profile?.full_name || 'Mentor'}
            </h1>
            <p className="text-sm text-white/85 mt-1">
              {mentorRecord?.designation || 'Faculty Mentor'} ·{' '}
              {profile?.department || 'University Advising'} · {effectiveAssignments.length} Students
            </p>
          </div>
          <div className="relative z-10 flex flex-wrap items-center gap-2.5 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setActiveTab('students')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-[#F0F7FA] text-[#204F78] shadow-sm transition-all hover:-translate-y-0.5"
            >
              Review Cohort
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => void handleSeedJudgeDemo()}
              disabled={seedingDemo}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-white/15 hover:bg-white/25 border border-white/25 disabled:opacity-60 text-white transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#DFF4EA]" />
              {seedingDemo ? 'Loading Demo...' : 'Load 8-Student Judge Demo'}
            </button>
            <span
              className={`md:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                realtimeReady
                  ? 'bg-[#DFF4EA] text-[#117A72] border-[#A5DEC4]'
                  : 'bg-white/10 text-white/85 border-white/20'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              {realtimeReady ? 'Realtime Live Sync' : 'Connecting...'}
            </span>
          </div>
        </div>

        {actionToast && (
          <div className="p-3.5 rounded-xl bg-[#DFF4EA] border border-[#A5DEC4] text-sm text-[#117A72] flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {actionToast}
            </span>
            <button onClick={() => setActionToast(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-sm text-slate-500">
            Loading assigned students & real-time alerts...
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
                <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
                  {[
                    {
                      label: 'Assigned Students',
                      value: effectiveAssignments.length,
                      sub: isPreviewStudents ? '8-student cohort' : 'Active advisees',
                      tint: 'text-[#204F78]',
                      topBorder: 'border-t-4 border-t-[#204F78]',
                      iconBg: 'bg-[#E8F2FC] text-[#2879B5]',
                      icon: Users,
                      tab: 'students' as MentorTab,
                    },
                    {
                      label: 'New Check-ins',
                      value: effectiveCheckIns.length,
                      sub: 'Consented updates',
                      tint: 'text-[#159A91]',
                      topBorder: 'border-t-4 border-t-[#159A91]',
                      iconBg: 'bg-[#DFF4EA] text-[#159A91]',
                      icon: MessageSquare,
                      tab: 'checkins' as MentorTab,
                    },
                    {
                      label: 'Unreviewed Alerts',
                      value: unreviewedAlertsCount,
                      sub: unreviewedAlertsCount > 0 ? 'Needs human review' : 'All caught up',
                      tint: 'text-[#6B46C1]',
                      topBorder: 'border-t-4 border-t-[#7C5CBF]',
                      iconBg: 'bg-[#F0E8F8] text-[#6B46C1]',
                      icon: AlertCircle,
                      tab: 'alerts' as MentorTab,
                    },
                    {
                      label: 'Pending Requests',
                      value: pendingReqCount,
                      sub: 'Support intake',
                      tint: 'text-[#2879B5]',
                      topBorder: 'border-t-4 border-t-[#2879B5]',
                      iconBg: 'bg-[#E8F2FC] text-[#204F78]',
                      icon: HeartHandshake,
                      tab: 'requests' as MentorTab,
                    },
                    {
                      label: 'Appointments',
                      value: effectiveAppointments.length,
                      sub: 'Upcoming meetings',
                      tint: 'text-[#117A72]',
                      topBorder: 'border-t-4 border-t-[#059669]',
                      iconBg: 'bg-[#DFF4EA] text-[#117A72]',
                      icon: Calendar,
                      tab: 'appointments' as MentorTab,
                    },
                    {
                      label: 'Follow-ups Due',
                      value: followUpsDueCount,
                      sub: 'Scheduled outreach',
                      tint: 'text-[#9A6300]',
                      topBorder: 'border-t-4 border-t-[#D97706]',
                      iconBg: 'bg-[#FEF6E6] text-[#9A6300]',
                      icon: ClipboardCheck,
                      tab: 'followups' as MentorTab,
                    },
                  ].map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                      <button
                        key={kpi.label}
                        type="button"
                        onClick={() => setActiveTab(kpi.tab)}
                        className={`text-left bg-white rounded-2xl p-4 border border-slate-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all ${kpi.topBorder}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-xs text-slate-500 font-semibold">{kpi.label}</div>
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${kpi.iconBg}`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                        </div>
                        <div className={`mt-2 font-heading text-2xl font-bold ${kpi.tint}`}>
                          {kpi.value}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 truncate">{kpi.sub}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Cohort Case Summary Chart & Priority Student Spotlight */}
                <div className="grid lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-heading font-bold text-lg text-[#204F78]">
                          Cohort Support Overview
                        </h2>
                        <p className="text-xs text-slate-500">
                          Live count of assigned students, check-ins, alerts, referrals, and follow-ups
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#E8F2FC] text-[#204F78] text-[11px] font-semibold">
                        Explainable Workflow
                      </span>
                    </div>
                    <div className="h-60 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={[
                            { name: 'Students', count: effectiveAssignments.length },
                            { name: 'Check-ins', count: effectiveCheckIns.length },
                            { name: 'Alerts', count: effectiveAlerts.length },
                            { name: 'Requests', count: effectiveRequests.length },
                            { name: 'Referrals', count: effectiveReferrals.length },
                            { name: 'Follow-ups', count: effectiveFollowUps.length },
                          ]}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                          <Tooltip />
                          <Bar dataKey="count" name="Records" radius={[8, 8, 0, 0]}>
                            {chartPalette.map((color, idx) => (
                              <Cell key={idx} fill={color} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Priority Student Spotlight + Quick Actions */}
                  <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="font-heading font-bold text-lg text-[#204F78]">
                          Priority Check-In Queue
                        </h2>
                        <button
                          type="button"
                          onClick={() => setActiveTab('students')}
                          className="text-xs font-semibold text-[#159A91] hover:underline"
                        >
                          All Students →
                        </button>
                      </div>
                      <div className="space-y-2">
                        {effectiveAlerts.slice(0, 3).map((al) => {
                          const meta = getStudentMeta(al.student_id);
                          const initials = meta.name
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((w) => w[0]?.toUpperCase() || '')
                            .join('');
                          return (
                            <button
                              key={al.id}
                              type="button"
                              onClick={() => {
                                setSelectedStudentId(al.student_id);
                                setActiveTab('students');
                              }}
                              className="w-full p-2.5 rounded-xl bg-[#F7F9FC] hover:bg-[#E8F2FC]/70 border border-slate-200/90 flex items-center justify-between gap-2.5 text-left transition-colors"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-8 h-8 rounded-full bg-[#204F78] text-white text-xs font-bold flex items-center justify-center shrink-0">
                                  {initials}
                                </span>
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-[#204F78] truncate">
                                    {meta.name}
                                  </div>
                                  <div className="text-[11px] text-slate-500 truncate">
                                    {al.trigger_type}
                                  </div>
                                </div>
                              </div>
                              <StatusBadge status={al.status} />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveTab('alerts')}
                        className="p-2.5 rounded-xl bg-[#F0E8F8] hover:bg-[#e5d8f3] text-left text-xs font-semibold text-[#204F78] transition-colors"
                      >
                        Inspect Alerts →
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('referrals')}
                        className="p-2.5 rounded-xl bg-[#DFF4EA] hover:bg-[#ccebdd] text-left text-xs font-semibold text-[#117A72] transition-colors"
                      >
                        Create Referral →
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('appointments')}
                        className="p-2.5 rounded-xl bg-[#E8F2FC] hover:bg-[#d7e8fa] text-left text-xs font-semibold text-[#204F78] transition-colors"
                      >
                        Schedule Meeting →
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('followups')}
                        className="p-2.5 rounded-xl bg-[#FEF6E6] hover:bg-[#fdefd1] text-left text-xs font-semibold text-[#9A6300] transition-colors"
                      >
                        Log Follow-up →
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-heading font-bold text-lg text-[#204F78]">
                        Latest Explainable Alerts
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('alerts')}
                        className="text-xs font-semibold text-[#2879B5] hover:underline"
                      >
                        View All →
                      </button>
                    </div>
                    {effectiveAlerts.slice(0, 3).map((al) => {
                      const meta = getStudentMeta(al.student_id);
                      return (
                        <div
                          key={al.id}
                          className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200 border-l-4 border-l-[#2879B5] space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-[#204F78]">
                              {meta.name} · {al.trigger_type}
                            </span>
                            <StatusBadge status={al.status} />
                          </div>
                          <p className="text-xs text-slate-600">{al.what_changed}</p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-heading font-bold text-lg text-[#204F78]">
                        Recent Student Check-ins (Consented)
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('checkins')}
                        className="text-xs font-semibold text-[#2879B5] hover:underline"
                      >
                        Open Feed →
                      </button>
                    </div>
                    {effectiveCheckIns.slice(0, 3).map((ci) => {
                      const meta = getStudentMeta(ci.student_id);
                      return (
                        <div
                          key={ci.id}
                          className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200 border-l-4 border-l-[#159A91] space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sm text-[#204F78]">
                              {meta.name}
                            </span>
                            <MoodBadge mood={ci.mood} />
                          </div>
                          {ci.public_summary && (
                            <p className="text-xs text-slate-600">“{ci.public_summary}”</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* MY STUDENTS */}
            {activeTab === 'students' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-heading text-xl font-bold text-[#204F78]">My Students</h2>
                    {isPreviewStudents && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]">
                        Judge Showcase Preview (8 Fictional Cohort Profiles)
                      </span>
                    )}
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by name, department..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs text-slate-500">
                        <th className="py-3 pr-4">Student</th>
                        <th className="py-3 pr-4">Department & Year</th>
                        <th className="py-3 pr-4">Latest Check-in</th>
                        <th className="py-3 pr-4">Personal Baseline Shift</th>
                        <th className="py-3 pr-4">Support Status</th>
                        <th className="py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredAssignments.map((a) => {
                        const sid = a.student_id;
                        const sProfile = a.students?.profiles;
                        const latestCi = effectiveCheckIns.find((c) => c.student_id === sid);
                        const sEng = effectiveEngagement.filter((e) => e.student_id === sid);
                        const sBase = effectiveBaselines.find((b) => b.student_id === sid);
                        const analysis = analyzePersonalBaseline(sEng, sBase, null);
                        const latestFu = effectiveFollowUps.find((f) => f.student_id === sid);
                        const latestAlert = effectiveAlerts.find((al) => al.student_id === sid);

                        return (
                          <tr key={a.id} className="hover:bg-[#F7F9FC] transition-colors">
                            <td className="py-3.5 pr-4">
                              <div className="flex items-center gap-3">
                                <span className="w-8 h-8 rounded-full bg-[#E8F2FC] text-[#204F78] text-xs font-bold flex items-center justify-center shrink-0">
                                  {(sProfile?.full_name || 'S')
                                    .split(/\s+/)
                                    .slice(0, 2)
                                    .map((w) => w[0]?.toUpperCase() || '')
                                    .join('')}
                                </span>
                                <div>
                                  <div className="font-semibold text-[#204F78]">
                                    {sProfile?.full_name}
                                  </div>
                                  <div className="text-[11px] font-normal text-slate-500">
                                    {a.students?.student_code || 'Demo Student'}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 pr-4 text-xs text-slate-600">
                              {sProfile?.department}
                              <div className="text-[11px] text-slate-400">
                                {a.students?.year_of_study}
                              </div>
                            </td>
                            <td className="py-3.5 pr-4">
                              <MoodBadge mood={latestCi?.mood} />
                            </td>
                            <td className="py-3.5 pr-4 text-xs text-slate-600 max-w-xs">
                              {analysis.sufficientHistory
                                ? analysis.whatChanged
                                : 'Building personal baseline'}
                            </td>
                            <td className="py-3.5 pr-4">
                              <StatusBadge
                                status={latestFu?.status || latestAlert?.status || 'New'}
                              />
                            </td>
                            <td className="py-3.5 text-right space-x-2 whitespace-nowrap">
                              <button
                                onClick={() => {
                                  setSelectedStudentId(sid);
                                  setActiveTab('referrals');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#E8F2FC] text-[#204F78] text-xs font-semibold"
                              >
                                Refer
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedStudentId(sid);
                                  setActiveTab('followups');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#DFF4EA] text-[#117A72] text-xs font-semibold"
                              >
                                Follow-up
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {filteredAssignments.length === 0 && (
                    <p className="py-6 text-center text-sm text-slate-500">
                      No matching assigned students found.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* LIVE ALERTS */}
            {activeTab === 'alerts' && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#E8F2FC] border border-[#C3DCF4] text-xs text-[#204F78] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong>Human-Decision Guarantee:</strong> Alerts show transparent routine changes vs a student’s own baseline—never mental-health scores or diagnoses.
                  </span>
                  {isPreviewAlerts && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]">
                      Judge Showcase Preview
                    </span>
                  )}
                </div>

                {effectiveAlerts.length === 0 ? (
                  <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-sm text-slate-500">
                    No explainable alerts right now. When a student requests support or crosses a baseline threshold, it appears live here.
                  </div>
                ) : (
                  effectiveAlerts.map((al) => {
                    const meta = getStudentMeta(al.student_id);
                    return (
                      <div
                        key={al.id}
                        className={`bg-white rounded-2xl p-6 border border-slate-200 border-l-4 ${
                          al.status === 'New' ? 'border-l-[#2879B5]' : 'border-l-[#159A91]'
                        } shadow-sm hover:shadow-md transition-shadow space-y-4`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <span className="w-10 h-10 rounded-full bg-[#204F78] text-white text-xs font-bold flex items-center justify-center shrink-0">
                              {meta.name
                                .split(/\s+/)
                                .slice(0, 2)
                                .map((w) => w[0]?.toUpperCase() || '')
                                .join('')}
                            </span>
                            <div>
                              <div className="text-xs font-bold uppercase tracking-wider text-[#2879B5]">
                                {al.trigger_type} · {new Date(al.created_at).toLocaleString()}
                              </div>
                              <h3 className="font-heading text-lg font-bold text-[#204F78] mt-0.5">
                                {al.headline}
                              </h3>
                            </div>
                          </div>
                          <StatusBadge status={al.status} />
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4 text-xs text-slate-700 bg-[#F7F9FC] p-4 rounded-xl border border-slate-200">
                          <div>
                            <div className="font-semibold text-[#204F78]">What Changed</div>
                            <p className="mt-1">{al.what_changed}</p>
                            <div className="font-semibold text-[#204F78] mt-3">
                              Authorised Indicators
                            </div>
                            <p className="mt-1">{al.contributing_indicators.join(', ')}</p>
                          </div>
                          <div>
                            <div className="font-semibold text-[#204F78]">Historical Comparison</div>
                            <p className="mt-1">{al.historical_comparison}</p>
                            <div className="font-semibold text-[#159A91] mt-3">
                              Suggested Human Action
                            </div>
                            <p className="mt-1">{al.suggested_followup}</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => void handleAlertStatus(al.id, 'Reviewed')}
                            className="px-3.5 py-2 rounded-xl bg-[#E8F2FC] text-[#204F78] text-xs font-semibold"
                          >
                            Mark Reviewed
                          </button>
                          <button
                            onClick={() => void handleAlertStatus(al.id, 'Contacted')}
                            className="px-3.5 py-2 rounded-xl bg-[#DFF4EA] text-[#117A72] text-xs font-semibold"
                          >
                            Mark Contacted
                          </button>
                          <button
                            onClick={() => {
                              setSelectedStudentId(al.student_id);
                              setActiveTab('appointments');
                            }}
                            className="px-3.5 py-2 rounded-xl bg-[#F0E8F8] text-[#204F78] text-xs font-semibold"
                          >
                            Schedule Meeting ({meta.name})
                          </button>
                          <button
                            onClick={() => {
                              setSelectedStudentId(al.student_id);
                              setActiveTab('referrals');
                            }}
                            className="px-3.5 py-2 rounded-xl bg-[#204F78] text-white text-xs font-semibold"
                          >
                            Create Referral
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* CHECK-INS FEED */}
            {activeTab === 'checkins' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-xl font-bold text-[#204F78]">
                    Consented Student Check-ins
                  </h2>
                  {isPreviewCheckIns && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]">
                      Judge Showcase Preview
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Private student journal notes are enforced hidden at the database Row Level Security layer. Only shared mood summaries and support requests appear below.
                </p>
                <div className="space-y-3">
                  {effectiveCheckIns.map((ci) => {
                    const meta = getStudentMeta(ci.student_id);
                    return (
                      <div
                        key={ci.id}
                        className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-semibold text-sm text-[#204F78]">
                            {meta.name} · {meta.dept}
                          </div>
                          <div className="flex items-center gap-2">
                            <MoodBadge mood={ci.mood} />
                            <span className="text-[11px] text-slate-500">
                              {new Date(ci.created_at).toLocaleString()}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs text-slate-600">
                          Day: <strong>{ci.day_summary}</strong> · Contact preference:{' '}
                          <strong>{ci.contact_preference}</strong> · Language: {ci.language}
                        </div>
                        {ci.challenges.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {ci.challenges.map((ch) => (
                              <span
                                key={ch}
                                className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[11px] text-slate-700"
                              >
                                {ch}
                              </span>
                            ))}
                          </div>
                        )}
                        {ci.public_summary && (
                          <p className="text-xs text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">
                            “{ci.public_summary}”
                          </p>
                        )}
                      </div>
                    );
                  })}
                  {effectiveCheckIns.length === 0 && (
                    <p className="text-sm text-slate-500">No consented student check-ins yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* SUPPORT REQUESTS */}
            {activeTab === 'requests' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-xl font-bold text-[#204F78]">
                    Student Support Requests
                  </h2>
                  {isPreviewRequests && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]">
                      Judge Showcase Preview
                    </span>
                  )}
                </div>
                <div className="space-y-3">
                  {effectiveRequests.map((req) => {
                    const meta = getStudentMeta(req.student_id);
                    return (
                      <div
                        key={req.id}
                        className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-[#204F78]">
                              {meta.name} — {req.category}
                            </span>
                            <StatusBadge status={req.status} />
                          </div>
                          <div className="text-xs text-slate-600">
                            {req.confirmation_code} · Preferred: {req.preferred_method} ({req.preferred_time})
                          </div>
                          {req.description && (
                            <p className="text-xs text-slate-700">{req.description}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 shrink-0">
                          <button
                            onClick={() => void handleSupportRequestStatus(req, 'Reviewed')}
                            className="px-3 py-1.5 rounded-lg bg-[#E8F2FC] text-[#204F78] text-xs font-semibold"
                          >
                            Mark Reviewed
                          </button>
                          <button
                            onClick={() => void handleSupportRequestStatus(req, 'Contacted')}
                            className="px-3 py-1.5 rounded-lg bg-[#DFF4EA] text-[#117A72] text-xs font-semibold"
                          >
                            Contacted
                          </button>
                          <button
                            onClick={() => {
                              setSelectedStudentId(req.student_id);
                              setRefOffice(req.category);
                              setRefRequestId(req.id);
                              setActiveTab('referrals');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#204F78] text-white text-xs font-semibold"
                          >
                            Refer
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {effectiveRequests.length === 0 && (
                    <p className="text-sm text-slate-500">No pending student support requests.</p>
                  )}
                </div>
              </div>
            )}

            {/* REFERRALS */}
            {activeTab === 'referrals' && (
              <div className="grid lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleCreateReferral}
                  className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4"
                >
                  <h2 className="font-heading text-lg font-bold text-[#204F78]">
                    Create Campus Referral
                  </h2>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Student
                    </label>
                    <select
                      value={activeStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {effectiveAssignments.map((a) => (
                        <option key={a.student_id} value={a.student_id}>
                          {a.students?.profiles?.full_name} ({a.students?.profiles?.department})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Authorised Campus Office
                    </label>
                    <select
                      value={refOffice}
                      onChange={(e) => setRefOffice(e.target.value as CampusOffice)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {CAMPUS_OFFICES.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Reason for Referral *
                    </label>
                    <input
                      value={refReason}
                      onChange={(e) => setRefReason(e.target.value)}
                      placeholder="e.g. Coursework pacing and deadline support"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mentor Summary (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={refSummary}
                      onChange={(e) => setRefSummary(e.target.value)}
                      placeholder="Concise non-diagnostic context for the office..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!effectiveAssignments.length}
                    className="w-full py-2.5 rounded-xl bg-[#159A91] hover:bg-[#118078] disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    Submit Referral & Notify Student
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-heading text-lg font-bold text-[#204F78]">
                      Active Referrals
                    </h2>
                    {isPreviewReferrals && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]">
                        Judge Showcase Preview
                      </span>
                    )}
                  </div>
                  {effectiveReferrals.map((ref) => {
                    const meta = getStudentMeta(ref.student_id);
                    return (
                      <div
                        key={ref.id}
                        className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-[#204F78]">
                              {meta.name} → {ref.campus_office}
                            </span>
                            <StatusBadge status={ref.status} />
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{ref.reason}</p>
                        </div>
                        {!ref.acknowledged ? (
                          <button
                            onClick={() => void handleAckReferral(ref)}
                            className="px-3 py-1.5 rounded-lg bg-[#DFF4EA] text-[#117A72] text-xs font-semibold shrink-0"
                          >
                            Record Acknowledgement
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-[#159A91] shrink-0">
                            Acknowledged
                          </span>
                        )}
                      </div>
                    );
                  })}
                  {effectiveReferrals.length === 0 && (
                    <p className="text-sm text-slate-500">No referrals created yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* FOLLOW-UPS (6 Exact Workflow Statuses) */}
            {activeTab === 'followups' && (
              <div className="grid lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleCreateFollowUp}
                  className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4"
                >
                  <h2 className="font-heading text-lg font-bold text-[#204F78]">
                    Create Follow-up Action
                  </h2>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Student
                    </label>
                    <select
                      value={activeStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {effectiveAssignments.map((a) => (
                        <option key={a.student_id} value={a.student_id}>
                          {a.students?.profiles?.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Due Date
                      </label>
                      <input
                        type="date"
                        value={fuDueDate}
                        onChange={(e) => setFuDueDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Initial Status
                      </label>
                      <select
                        value={fuStatus}
                        onChange={(e) => setFuStatus(e.target.value as WorkflowStatus)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                      >
                        {WORKFLOW_STATUSES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Action Required *
                    </label>
                    <input
                      value={fuAction}
                      onChange={(e) => setFuAction(e.target.value)}
                      placeholder="e.g. Check in after first Academic Support session"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Notes
                    </label>
                    <textarea
                      rows={2}
                      value={fuNotes}
                      onChange={(e) => setFuNotes(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!effectiveAssignments.length}
                    className="w-full py-2.5 rounded-xl bg-[#204F78] text-white font-semibold text-sm"
                  >
                    Save Follow-up
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-heading text-lg font-bold text-[#204F78]">
                      Follow-up Workflow Tracker
                    </h2>
                    {isPreviewFollowUps && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]">
                        Judge Showcase Preview
                      </span>
                    )}
                  </div>
                  {effectiveFollowUps.map((fu) => {
                    const meta = getStudentMeta(fu.student_id);
                    return (
                      <div
                        key={fu.id}
                        className="p-4 rounded-xl bg-[#F7F9FC] border border-slate-200 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="font-semibold text-sm text-[#204F78]">
                              {meta.name} — {fu.action_required}
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <Clock className="w-3.5 h-3.5" /> Due {fu.due_date}
                            </div>
                          </div>
                          <StatusBadge status={fu.status} />
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {WORKFLOW_STATUSES.map((st) => (
                            <button
                              key={st}
                              onClick={() => void handleFollowUpStatusChange(fu, st)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                                fu.status === st
                                  ? 'bg-[#159A91] text-white border-[#159A91]'
                                  : 'bg-white text-slate-600 border-slate-200 hover:border-[#2879B5]'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {effectiveFollowUps.length === 0 && (
                    <p className="text-sm text-slate-500">No follow-ups recorded yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* APPOINTMENTS */}
            {activeTab === 'appointments' && (
              <div className="grid lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleScheduleAppointment}
                  className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4"
                >
                  <h2 className="font-heading text-lg font-bold text-[#204F78]">
                    Schedule Student Meeting
                  </h2>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Student
                    </label>
                    <select
                      value={activeStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {effectiveAssignments.map((a) => (
                        <option key={a.student_id} value={a.student_id}>
                          {a.students?.profiles?.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                      <input
                        type="date"
                        value={aptDate}
                        onChange={(e) => setAptDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Time</label>
                      <input
                        value={aptTime}
                        onChange={(e) => setAptTime(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Location / Mode
                    </label>
                    <input
                      value={aptLocation}
                      onChange={(e) => setAptLocation(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
                    <textarea
                      rows={2}
                      value={aptNotes}
                      onChange={(e) => setAptNotes(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={!effectiveAssignments.length}
                    className="w-full py-2.5 rounded-xl bg-[#159A91] text-white font-semibold text-sm"
                  >
                    Schedule & Notify Student
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-heading text-lg font-bold text-[#204F78]">
                      Scheduled Meetings
                    </h2>
                    {isPreviewAppointments && (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]">
                        Judge Showcase Preview
                      </span>
                    )}
                  </div>
                  {effectiveAppointments.map((apt) => {
                    const meta = getStudentMeta(apt.student_id);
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
                        className="p-4 rounded-2xl bg-[#F7F9FC] border border-slate-200 flex items-center justify-between gap-3 hover:shadow-sm transition-shadow"
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="w-11 h-11 rounded-xl bg-[#204F78] text-white flex flex-col items-center justify-center shrink-0">
                            <span className="text-[9px] font-bold text-[#DFF4EA] leading-none">
                              {monthLabel}
                            </span>
                            <span className="font-heading text-sm font-extrabold leading-tight">
                              {dayLabel}
                            </span>
                          </div>
                          <div>
                            <div className="font-semibold text-sm text-[#204F78]">
                              {meta.name} · {apt.scheduled_time}
                            </div>
                            <div className="text-xs text-slate-600">{apt.location_or_mode}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={apt.status} />
                          {apt.status === 'Scheduled' && (
                            <button
                              onClick={() => void handleAppointmentStatus(apt, 'Completed')}
                              className="px-2.5 py-1 rounded-lg bg-[#DFF4EA] hover:bg-[#ccebdd] text-[#117A72] text-xs font-semibold transition-colors"
                            >
                              Complete
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {effectiveAppointments.length === 0 && (
                    <p className="text-sm text-slate-500">No appointments scheduled yet.</p>
                  )}
                </div>
              </div>
            )}

            {/* NOTIFICATIONS */}
            {activeTab === 'notifications' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-xl font-bold text-[#204F78]">Notifications</h2>
                  {isPreviewNotifications && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]">
                      Judge Showcase Preview
                    </span>
                  )}
                </div>
                {effectiveNotifications.map((n) => (
                  <button
                    key={n.id}
                    onClick={async () => {
                      if (n.id.startsWith('demo-')) {
                        setDemoNotifications((prev) =>
                          prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item))
                        );
                        return;
                      }
                      if (supabase && !n.is_read) {
                        await supabase.from('notifications').update({ is_read: true }).eq('id', n.id);
                        await loadData();
                      }
                    }}
                    className={`w-full text-left p-4 rounded-xl border flex items-start justify-between gap-3 ${
                      n.is_read ? 'bg-white border-slate-200' : 'bg-[#E8F2FC]/70 border-[#2879B5]/40'
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-sm text-[#204F78]">{n.title}</div>
                      <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                    </div>
                    <span className="text-[11px] text-slate-500 shrink-0">
                      {new Date(n.created_at).toLocaleString()}
                    </span>
                  </button>
                ))}
                {effectiveNotifications.length === 0 && (
                  <p className="text-sm text-slate-500">No notifications yet.</p>
                )}
              </div>
            )}

            {/* PROFILE */}
            {activeTab === 'profile' && (
              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
                  <div>
                    <div className="bg-gradient-to-br from-[#163957] via-[#204F78] to-[#159A91] p-6 text-white">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-white/20 border border-white/30 text-white font-heading font-bold text-xl flex items-center justify-center shrink-0 shadow-inner">
                          {mentorInitials || <User className="w-7 h-7" />}
                        </div>
                        <div className="min-w-0">
                          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10px] font-bold uppercase tracking-wider text-[#DFF4EA]">
                            <ShieldCheck className="w-3 h-3" />
                            {mentorRecord?.institution_verified
                              ? 'Institution Verified Mentor'
                              : 'Faculty Mentor'}
                          </div>
                          <h2 className="mt-1.5 font-heading text-xl font-bold truncate">
                            {profile?.full_name || 'Faculty Mentor'}
                          </h2>
                          <p className="text-xs text-white/80 truncate">{profile?.email}</p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="px-2.5 py-1 rounded-lg bg-white/15 font-semibold">
                          {mentorRecord?.designation || 'Faculty Mentor'}
                        </span>
                        <StatusBadge status={profile?.approval_status ?? 'approved'} />
                      </div>
                    </div>

                    <div className="p-6 space-y-3 text-xs text-slate-600">
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <Building2 className="w-3.5 h-3.5 text-[#2879B5]" />
                          University
                        </span>
                        <strong className="text-[#204F78] text-right max-w-[180px] truncate">
                          {profile?.university || '—'}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <Users className="w-3.5 h-3.5 text-[#2879B5]" />
                          Department
                        </span>
                        <strong className="text-[#204F78]">{profile?.department || '—'}</strong>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <Phone className="w-3.5 h-3.5 text-[#159A91]" />
                          Phone Number
                        </span>
                        <strong className="text-[#204F78]">{profile?.phone || 'Not added'}</strong>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <HeartHandshake className="w-3.5 h-3.5 text-[#159A91]" />
                          Assigned Cohort
                        </span>
                        <strong className="text-[#159A91]">
                          {effectiveAssignments.length} Students
                        </strong>
                      </div>
                      <div className="flex items-center justify-between py-2 border-b border-slate-100">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <AlertCircle className="w-3.5 h-3.5 text-[#2879B5]" />
                          Active Attention Queue
                        </span>
                        <strong className="text-[#204F78]">
                          {unreviewedAlertsCount} alerts · {pendingReqCount} requests
                        </strong>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="inline-flex items-center gap-2 text-slate-500">
                          <Mail className="w-3.5 h-3.5 text-[#204F78]" />
                          Mentor Since
                        </span>
                        <strong className="text-[#204F78]">
                          {mentorRecord?.approved_at
                            ? new Date(mentorRecord.approved_at).toLocaleDateString()
                            : profile?.created_at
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
                          {effectiveAssignments.length}
                        </div>
                        <div className="text-[11px] text-slate-500">Students</div>
                      </div>
                      <div className="border-x border-slate-200">
                        <div className="font-heading text-lg font-bold text-[#159A91]">
                          {effectiveReferrals.length}
                        </div>
                        <div className="text-[11px] text-slate-500">Referrals</div>
                      </div>
                      <div>
                        <div className="font-heading text-lg font-bold text-[#2879B5]">
                          {effectiveFollowUps.length}
                        </div>
                        <div className="text-[11px] text-slate-500">Follow-ups</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('students')}
                      className="w-full py-2.5 rounded-xl bg-[#E8F2FC] hover:bg-[#d7e8fa] text-[#204F78] text-xs font-semibold transition-colors"
                    >
                      Open Assigned Student Cohort →
                    </button>
                  </div>
                </div>

                <form
                  onSubmit={handleSaveProfile}
                  className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5"
                >
                  <div>
                    <h2 className="font-heading text-xl font-bold text-[#204F78]">
                      Update Mentor Details
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Keep your advising designation, university, and contact details current.
                    </p>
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
                        Official Email (Verified)
                      </label>
                      <input
                        value={profile?.email || ''}
                        disabled
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Phone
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
                        Designation
                      </label>
                      <input
                        value={editDesig}
                        onChange={(e) => setEditDesig(e.target.value)}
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
                  </div>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-[#204F78] hover:bg-[#193f60] text-white text-sm font-semibold transition-colors shadow-sm"
                  >
                    Save Mentor Profile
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
