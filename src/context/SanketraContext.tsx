import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppScreenMode,
  CheckInRecord,
  ConsentSettings,
  ContactOutcome,
  ContactPreference,
  DepartmentReferral,
  FollowUpTask,
  JourneyStepState,
  MentorNavTab,
  MentorNotification,
  MoodOption,
  PrototypeRuleConfig,
  RoleView,
  SanketraState,
  StudentNavTab,
  StudentRecord,
  SupportConcern,
  SupportDepartment,
  SupportRequest,
} from '../types/sanketra';
import {
  createInitialJourneySteps,
  createSeedData,
  DEPARTMENT_DEFAULT_CONTACTS,
} from '../data/seedData';
import { evaluateStudentSignals } from '../engine/rulesEngine';

const STORAGE_KEY = 'sanketra_demo_state_v1';

interface SanketraContextValue {
  state: SanketraState;
  activeStudent: StudentRecord;
  selectedMentorStudent: StudentRecord;
  toastMessage: string | null;
  clearToast: () => void;
  setScreenMode: (mode: AppScreenMode) => void;
  loginAsStudent: (studentId: string) => void;
  loginAsMentor: () => void;
  logoutToHero: () => void;
  setActiveRole: (role: RoleView) => void;
  setStudentNav: (tab: StudentNavTab) => void;
  setMentorNav: (tab: MentorNavTab) => void;
  setActiveStudentId: (id: string) => void;
  setSelectedMentorStudentId: (id: string) => void;
  setSelectedNotificationId: (id: string | null) => void;
  preselectedSupportCategory: SupportDepartment | null;
  setPreselectedSupportCategory: (dept: SupportDepartment | null) => void;
  submitCheckIn: (payload: {
    mood: MoodOption;
    concerns: SupportConcern[];
    note: string;
    contactPreference: ContactPreference;
  }) => { confirmationId: string; mentorNotified: boolean };
  submitSupportRequest: (payload: {
    category: SupportDepartment;
    description: string;
    preferredMethod: 'Campus Video / In-person' | 'University Email' | 'Phone Call';
    preferredTime: string;
    shareWithMentor: boolean;
  }) => SupportRequest;
  updateConsent: (key: keyof ConsentSettings, value: boolean) => void;
  markStudentNotificationRead: (id: string) => void;
  markNotificationReviewed: (notificationId: string) => void;
  recordMentorInteraction: (payload: {
    studentId: string;
    summary: string;
    outcome: ContactOutcome;
    internalNote?: string;
  }) => void;
  createDepartmentReferral: (payload: {
    studentId: string;
    department: SupportDepartment;
    reason: string;
    summary: string;
    consentConfirmed: boolean;
    assignedContact: string;
  }) => DepartmentReferral;
  acknowledgeReferral: (referralId: string) => void;
  scheduleAppointment: (payload: {
    referralId: string;
    date: string;
    time: string;
    appointmentStatus?: 'Scheduled' | 'Attended';
  }) => void;
  saveFollowUp: (payload: {
    studentId: string;
    dueDate: string;
    actionRequired: string;
    note: string;
    department?: SupportDepartment;
    referralId?: string;
  }) => void;
  toggleFollowUpComplete: (followUpId: string) => void;
  rescheduleFollowUp: (followUpId: string, newDate: string) => void;
  updateRuleConfig: (config: PrototypeRuleConfig) => void;
  resetDemoData: () => void;
}

const SanketraContext = createContext<SanketraContextValue | null>(null);

function nowLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function updateStudentJourney(
  student: StudentRecord,
  patch: Partial<Record<JourneyStepState['key'], Partial<JourneyStepState>>>,
  journeyStatus?: StudentRecord['journeyStatus'],
  reviewStatus?: StudentRecord['status']
): StudentRecord {
  const updatedSteps = (
    student.journeySteps?.length ? student.journeySteps : createInitialJourneySteps()
  ).map((step) => (patch[step.key] ? { ...step, ...patch[step.key] } : step));

  return {
    ...student,
    journeySteps: updatedSteps,
    journeyStatus: journeyStatus ?? student.journeyStatus,
    status: reviewStatus ?? student.status,
  };
}

function concernToDepartment(concerns: SupportConcern[]): SupportDepartment {
  if (concerns.includes('Financial concerns')) return 'Financial Aid';
  if (concerns.includes('Personal challenges')) return 'Counselling & Wellbeing';
  if (concerns.includes('Social or relationship concerns')) return 'Student Welfare';
  return 'Academic Support';
}

export const SanketraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SanketraState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as SanketraState;
        if (parsed && Array.isArray(parsed.students) && parsed.students.length >= 8) {
          const mode = parsed.screenMode ?? 'hero';
          return {
            ...parsed,
            screenMode: mode,
            loggedIn: parsed.loggedIn ?? mode === 'app',
          };
        }
      }
    } catch {
      // Fallback to fresh seed
    }
    return createSeedData();
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [preselectedSupportCategory, setPreselectedSupportCategory] =
    useState<SupportDepartment | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [state]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 4500);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const activeStudent =
    state.students.find((s) => s.id === state.activeStudentId) ?? state.students[0];
  const selectedMentorStudent =
    state.students.find((s) => s.id === state.selectedMentorStudentId) ?? state.students[0];

  const setScreenMode = (mode: AppScreenMode) => {
    setState((prev) => ({ ...prev, screenMode: mode }));
  };

  const loginAsStudent = (studentId: string) => {
    setState((prev) => ({
      ...prev,
      screenMode: 'app',
      loggedIn: true,
      activeRole: 'student',
      activeStudentId: studentId,
      studentNav: 'home',
    }));
  };

  const loginAsMentor = () => {
    setState((prev) => ({
      ...prev,
      screenMode: 'app',
      loggedIn: true,
      activeRole: 'mentor',
      mentorNav: 'overview',
    }));
  };

  const logoutToHero = () => {
    setState((prev) => ({ ...prev, screenMode: 'hero', loggedIn: false }));
  };

  const setActiveRole = (role: RoleView) => {
    setState((prev) => ({ ...prev, screenMode: 'app', loggedIn: true, activeRole: role }));
  };

  const setStudentNav = (tab: StudentNavTab) => {
    setState((prev) => ({ ...prev, studentNav: tab }));
  };

  const setMentorNav = (tab: MentorNavTab) => {
    setState((prev) => ({ ...prev, mentorNav: tab }));
  };

  const setActiveStudentId = (id: string) => {
    setState((prev) => ({ ...prev, activeStudentId: id }));
  };

  const setSelectedMentorStudentId = (id: string) => {
    setState((prev) => ({ ...prev, selectedMentorStudentId: id }));
  };

  const setSelectedNotificationId = (id: string | null) => {
    setState((prev) => ({ ...prev, selectedNotificationId: id }));
  };

  const submitCheckIn: SanketraContextValue['submitCheckIn'] = ({
    mood,
    concerns,
    note,
    contactPreference,
  }) => {
    const ts = `Today, ${nowLabel()}`;
    const checkInId = `CHK-${Date.now().toString().slice(-4)}`;
    const wantsContact = contactPreference === 'Yes, please.';
    const wantsInfo = contactPreference === 'I would like more information.';
    const confirmationCode = `SAA-${Math.floor(3000 + Math.random() * 6999)}`;

    let mentorNotified = false;

    setState((prev) => {
      const student = prev.students.find((s) => s.id === prev.activeStudentId) ?? prev.students[0];
      const canShareCheckIn = student.consent.shareCheckInWithMentor;

      const newCheckIn: CheckInRecord = {
        id: checkInId,
        studentId: student.id,
        date: ts,
        mood,
        concerns,
        note: note.trim(),
        contactPreference,
        sharedWithMentor: canShareCheckIn,
      };

      const ruleResult = evaluateStudentSignals(student, prev.ruleConfig, {
        requestedContact: wantsContact || wantsInfo,
        mood,
        concerns,
      });

      mentorNotified =
        wantsContact || wantsInfo || mood === 'Overwhelmed' || mood === 'Stressed' || ruleResult.shouldNotifyMentor;

      const updatedRequests = [...prev.supportRequests];
      if (wantsContact || wantsInfo) {
        updatedRequests.unshift({
          id: `REQ-${Date.now().toString().slice(-4)}`,
          confirmationCode,
          studentId: student.id,
          studentName: student.name,
          category: concernToDepartment(concerns),
          description:
            note.trim() ||
            `Wellbeing check-in (${mood})${concerns.length ? ` · Concerns: ${concerns.join(', ')}` : ''}`,
          preferredMethod: 'Campus Video / In-person',
          preferredTime: 'Next available mentor slot',
          shareWithMentor: true,
          createdAt: ts,
          source: 'Wellbeing Check-in',
          status: 'Awaiting Mentor Review',
        });
      }

      const updatedNotifications = [...prev.mentorNotifications];
      let newNotifId = prev.selectedNotificationId;
      if (mentorNotified) {
        const notifId = `NOTIF-${Date.now().toString().slice(-4)}`;
        newNotifId = notifId;
        const notifReasons =
          ruleResult.reasons.length > 0
            ? ruleResult.reasons
            : [
                canShareCheckIn
                  ? `Voluntary wellbeing check-in recorded (${mood}).`
                  : 'Student requested support contact (check-in mood kept private per consent settings).',
              ];
        if (wantsContact && !notifReasons.some((r) => r.toLowerCase().includes('contact'))) {
          notifReasons.push(`${student.name} requested a mentor conversation ("Yes, please.").`);
        }

        const newNotif: MentorNotification = {
          id: notifId,
          studentId: student.id,
          studentName: student.name,
          title: `Student Support Notification – ${student.name}`,
          summary: canShareCheckIn
            ? `Recent engagement shifts and ${student.name}'s voluntary check-in (${mood}) indicate they may appreciate human support.`
            : `${student.name} submitted a support prompt. Detailed check-in notes remain hidden per student privacy choices.`,
          reasons: notifReasons,
          noticedAt: ts,
          requestedContact: wantsContact || wantsInfo,
          triggerType:
            ruleResult.triggerType === 'No Trigger' ? 'Direct Request' : ruleResult.triggerType,
          reviewed: false,
        };
        updatedNotifications.unshift(newNotif);
      }

      const updatedStudent = updateStudentJourney(
        {
          ...student,
          latestMood: mood,
          latestConcern: concerns.length ? concerns.join(', ') : student.latestConcern,
          supportRequested: wantsContact || wantsInfo || student.supportRequested,
        },
        {
          submitted: {
            done: true,
            timestamp: ts,
            detail: wantsContact
              ? `Voluntary check-in (${mood}) + contact requested`
              : `Voluntary check-in (${mood}) saved`,
          },
          ...(mentorNotified
            ? {
                notified: {
                  done: true,
                  timestamp: ts,
                  detail: `Explainable alert sent to ${student.mentorName}`,
                },
              }
            : {}),
        },
        mentorNotified ? 'Awaiting Mentor Review' : student.journeyStatus,
        mentorNotified ? 'New Notification' : student.status
      );

      const newStudentNotif = {
        id: `SN-${Date.now().toString().slice(-4)}`,
        studentId: student.id,
        title: 'Wellbeing Check-in Saved',
        message: wantsContact
          ? `Thank you for sharing, ${student.name.split(' ')[0]}. ${student.mentorName} has been notified to reach out gently (Ref: ${confirmationCode}).`
          : `Your ${mood.toLowerCase()} check-in was saved privately. You can request support anytime.`,
        timestamp: ts,
        type: 'checkin' as const,
        read: false,
      };

      return {
        ...prev,
        students: prev.students.map((s) => (s.id === student.id ? updatedStudent : s)),
        checkIns: [newCheckIn, ...prev.checkIns],
        supportRequests: updatedRequests,
        mentorNotifications: updatedNotifications,
        selectedNotificationId: newNotifId,
        studentNotifications: [newStudentNotif, ...prev.studentNotifications],
        lastUpdatedAt: ts,
      };
    });

    showToast('Wellbeing check-in submitted and synced across Student & Mentor views.');
    return { confirmationId: confirmationCode, mentorNotified };
  };

  const submitSupportRequest: SanketraContextValue['submitSupportRequest'] = ({
    category,
    description,
    preferredMethod,
    preferredTime,
    shareWithMentor,
  }) => {
    const ts = `Today, ${nowLabel()}`;
    const confirmationCode = `SAA-${Math.floor(3000 + Math.random() * 6999)}`;
    const req: SupportRequest = {
      id: `REQ-${Date.now().toString().slice(-4)}`,
      confirmationCode,
      studentId: activeStudent.id,
      studentName: activeStudent.name,
      category,
      description:
        description.trim() || `Student requested support from ${category} (${preferredTime}).`,
      preferredMethod,
      preferredTime,
      shareWithMentor,
      createdAt: ts,
      source: 'Direct Request',
      status: 'Awaiting Mentor Review',
    };

    setState((prev) => {
      const student = prev.students.find((s) => s.id === prev.activeStudentId) ?? prev.students[0];
      const notifId = `NOTIF-${Date.now().toString().slice(-4)}`;

      const updatedNotifications = shareWithMentor
        ? [
            {
              id: notifId,
              studentId: student.id,
              studentName: student.name,
              title: `Direct Support Request – ${student.name}`,
              summary: `${student.name} submitted a direct request for ${category} (${preferredMethod}, ${preferredTime}).`,
              reasons: [
                `Direct support request in category: ${category}.`,
                `Preferred contact: ${preferredMethod} (${preferredTime}).`,
              ],
              noticedAt: ts,
              requestedContact: true,
              triggerType: 'Direct Request' as const,
              reviewed: false,
            },
            ...prev.mentorNotifications,
          ]
        : prev.mentorNotifications;

      const updatedStudent = updateStudentJourney(
        {
          ...student,
          latestConcern: category,
          supportRequested: true,
        },
        {
          submitted: {
            done: true,
            timestamp: ts,
            detail: `Support request (${confirmationCode}) for ${category}`,
          },
          notified: {
            done: true,
            timestamp: ts,
            detail: shareWithMentor
              ? `Routed to ${student.mentorName}`
              : `Routed directly to ${category} queue`,
          },
        },
        'Awaiting Mentor Review',
        'New Support Request'
      );

      return {
        ...prev,
        students: prev.students.map((s) => (s.id === student.id ? updatedStudent : s)),
        supportRequests: [req, ...prev.supportRequests],
        mentorNotifications: updatedNotifications,
        selectedNotificationId: shareWithMentor ? notifId : prev.selectedNotificationId,
        studentNotifications: [
          {
            id: `SN-${Date.now().toString().slice(-4)}`,
            studentId: student.id,
            title: `Support Request Confirmed (${confirmationCode})`,
            message: `Your ${category} request is active and tracked in My Support Journey.`,
            timestamp: ts,
            type: 'mentor',
            read: false,
          },
          ...prev.studentNotifications,
        ],
        lastUpdatedAt: ts,
      };
    });

    showToast(`Support request ${confirmationCode} submitted.`);
    return req;
  };

  const updateConsent: SanketraContextValue['updateConsent'] = (key, value) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === prev.activeStudentId
          ? { ...s, consent: { ...s.consent, [key]: value } }
          : s
      ),
      lastUpdatedAt: `Today, ${nowLabel()}`,
    }));
    showToast('Privacy & consent preference saved.');
  };

  const markStudentNotificationRead = (id: string) => {
    setState((prev) => ({
      ...prev,
      studentNotifications: prev.studentNotifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  };

  const markNotificationReviewed = (notificationId: string) => {
    const ts = `Today, ${nowLabel()}`;
    setState((prev) => {
      const target = prev.mentorNotifications.find((n) => n.id === notificationId);
      if (!target) return prev;
      return {
        ...prev,
        mentorNotifications: prev.mentorNotifications.map((n) =>
          n.id === notificationId ? { ...n, reviewed: true, reviewedAt: ts } : n
        ),
        students: prev.students.map((s) => {
          if (s.id !== target.studentId) return s;
          const nextStatus =
            s.status === 'New Notification' || s.status === 'New Support Request'
              ? 'Contact Needed'
              : s.status;
          return updateStudentJourney(
            s,
            {
              reviewed: {
                done: true,
                timestamp: ts,
                detail: `${s.mentorName} reviewed context & check-in`,
              },
            },
            s.journeyStatus,
            nextStatus
          );
        }),
        lastUpdatedAt: ts,
      };
    });
    showToast('Notification marked as reviewed.');
  };

  const recordMentorInteraction: SanketraContextValue['recordMentorInteraction'] = ({
    studentId,
    summary,
    outcome,
    internalNote,
  }) => {
    const ts = `Today, ${nowLabel()}`;
    setState((prev) => {
      const student = prev.students.find((s) => s.id === studentId);
      if (!student) return prev;

      const interaction = {
        id: `INT-${Date.now().toString().slice(-4)}`,
        studentId,
        date: ts,
        summary: summary.trim(),
        outcome,
        internalNote: internalNote?.trim(),
      };

      const nextReviewStatus =
        outcome === 'Declined contact' ? 'Completed' : 'Contacted';

      const updatedStudent = updateStudentJourney(
        student,
        {
          reviewed: {
            done: true,
            timestamp: student.journeySteps.find((st) => st.key === 'reviewed')?.timestamp ?? ts,
            detail: `${student.mentorName} reviewed context`,
          },
          contacted: {
            done: true,
            timestamp: ts,
            detail: `${outcome}: ${summary.trim().slice(0, 90)}`,
          },
        },
        outcome === 'Declined contact' ? 'Completed' : 'Contacted',
        nextReviewStatus
      );

      return {
        ...prev,
        students: prev.students.map((s) => (s.id === studentId ? updatedStudent : s)),
        interactions: [interaction, ...prev.interactions],
        supportRequests: prev.supportRequests.map((r) =>
          r.studentId === studentId && r.status === 'Awaiting Mentor Review'
            ? { ...r, status: 'Contacted' }
            : r
        ),
        mentorNotifications: prev.mentorNotifications.map((n) =>
          n.studentId === studentId && !n.reviewed
            ? { ...n, reviewed: true, reviewedAt: ts }
            : n
        ),
        studentNotifications: [
          {
            id: `SN-${Date.now().toString().slice(-4)}`,
            studentId,
            title: `Mentor Update from ${student.mentorName}`,
            message: `${student.mentorName} recorded a supportive conversation (${outcome}).`,
            timestamp: ts,
            type: 'mentor',
            read: false,
          },
          ...prev.studentNotifications,
        ],
        lastUpdatedAt: ts,
      };
    });
    showToast('Mentor interaction recorded and student timeline updated.');
  };

  const createDepartmentReferral: SanketraContextValue['createDepartmentReferral'] = ({
    studentId,
    department,
    reason,
    summary,
    consentConfirmed,
    assignedContact,
  }) => {
    const ts = `Today, ${nowLabel()}`;
    const targetStudent = state.students.find((s) => s.id === studentId) ?? state.students[0];
    const referral: DepartmentReferral = {
      id: `REF-${Date.now().toString().slice(-4)}`,
      studentId,
      studentName: targetStudent.name,
      department,
      reason: reason.trim(),
      summary: summary.trim(),
      consentConfirmed,
      createdAt: ts,
      assignedContact: assignedContact || DEPARTMENT_DEFAULT_CONTACTS[department],
      acknowledged: false,
      appointmentStatus: 'Pending Scheduling',
    };

    setState((prev) => {
      const student = prev.students.find((s) => s.id === studentId);
      if (!student) return prev;
      const updatedStudent = updateStudentJourney(
        student,
        {
          reviewed: {
            done: true,
            timestamp: student.journeySteps.find((st) => st.key === 'reviewed')?.timestamp ?? ts,
          },
          contacted: {
            done: true,
            timestamp: student.journeySteps.find((st) => st.key === 'contacted')?.timestamp ?? ts,
          },
          referred: {
            done: true,
            timestamp: ts,
            detail: `Referred to ${department} (${referral.assignedContact})`,
          },
        },
        'Referred',
        'Referral Pending'
      );

      return {
        ...prev,
        students: prev.students.map((s) => (s.id === studentId ? updatedStudent : s)),
        referrals: [referral, ...prev.referrals],
        supportRequests: prev.supportRequests.map((r) =>
          r.studentId === studentId &&
          (r.status === 'Awaiting Mentor Review' || r.status === 'Contacted')
            ? { ...r, status: 'Referred' }
            : r
        ),
        studentNotifications: [
          {
            id: `SN-${Date.now().toString().slice(-4)}`,
            studentId,
            title: `Referred to ${department}`,
            message: `${student.mentorName} connected you with ${department}. Track acknowledgement and booking in My Support Journey.`,
            timestamp: ts,
            type: 'referral',
            read: false,
          },
          ...prev.studentNotifications,
        ],
        lastUpdatedAt: ts,
      };
    });

    showToast(`${targetStudent.name} referred to ${department}.`);
    return referral;
  };

  const acknowledgeReferral = (referralId: string) => {
    const ts = `Today, ${nowLabel()}`;
    setState((prev) => {
      const target = prev.referrals.find((r) => r.id === referralId);
      if (!target) return prev;
      return {
        ...prev,
        referrals: prev.referrals.map((r) =>
          r.id === referralId ? { ...r, acknowledged: true, acknowledgedAt: ts } : r
        ),
        students: prev.students.map((s) =>
          s.id === target.studentId
            ? updateStudentJourney(s, {
                acknowledged: {
                  done: true,
                  timestamp: ts,
                  detail: `${target.department} confirmed receipt`,
                },
              })
            : s
        ),
        studentNotifications: [
          {
            id: `SN-${Date.now().toString().slice(-4)}`,
            studentId: target.studentId,
            title: `${target.department} Acknowledged Referral`,
            message: `${target.assignedContact} has received and acknowledged your referral.`,
            timestamp: ts,
            type: 'referral',
            read: false,
          },
          ...prev.studentNotifications,
        ],
        lastUpdatedAt: ts,
      };
    });
    showToast('Department acknowledgement recorded.');
  };

  const scheduleAppointment: SanketraContextValue['scheduleAppointment'] = ({
    referralId,
    date,
    time,
    appointmentStatus = 'Scheduled',
  }) => {
    const ts = `Today, ${nowLabel()}`;
    setState((prev) => {
      const target = prev.referrals.find((r) => r.id === referralId);
      if (!target) return prev;
      return {
        ...prev,
        referrals: prev.referrals.map((r) =>
          r.id === referralId
            ? {
                ...r,
                acknowledged: true,
                acknowledgedAt: r.acknowledgedAt ?? ts,
                appointmentDate: date,
                appointmentTime: time,
                appointmentStatus,
              }
            : r
        ),
        students: prev.students.map((s) =>
          s.id === target.studentId
            ? updateStudentJourney(
                s,
                {
                  acknowledged: {
                    done: true,
                    timestamp:
                      s.journeySteps.find((st) => st.key === 'acknowledged')?.timestamp ?? ts,
                    detail: `${target.department} confirmed receipt`,
                  },
                  appointment: {
                    done: true,
                    timestamp: `${date} at ${time}`,
                    detail: `${appointmentStatus} with ${target.department}`,
                  },
                },
                'Appointment Scheduled',
                'Follow-up Due'
              )
            : s
        ),
        supportRequests: prev.supportRequests.map((rq) =>
          rq.studentId === target.studentId ? { ...rq, status: 'Appointment Scheduled' } : rq
        ),
        studentNotifications: [
          {
            id: `SN-${Date.now().toString().slice(-4)}`,
            studentId: target.studentId,
            title: `Appointment ${appointmentStatus} (${target.department})`,
            message: `Your session with ${target.assignedContact} is ${appointmentStatus.toLowerCase()} for ${date} at ${time}.`,
            timestamp: ts,
            type: 'appointment',
            read: false,
          },
          ...prev.studentNotifications,
        ],
        lastUpdatedAt: ts,
      };
    });
    showToast(`Appointment ${appointmentStatus.toLowerCase()} for ${date} at ${time}.`);
  };

  const saveFollowUp: SanketraContextValue['saveFollowUp'] = ({
    studentId,
    dueDate,
    actionRequired,
    note,
    department,
    referralId,
  }) => {
    const ts = `Today, ${nowLabel()}`;
    setState((prev) => {
      const student = prev.students.find((s) => s.id === studentId);
      if (!student) return prev;
      const newTask: FollowUpTask = {
        id: `FU-${Date.now().toString().slice(-4)}`,
        studentId,
        studentName: student.name,
        referralId,
        department,
        dueDate,
        actionRequired: actionRequired.trim(),
        note: note.trim(),
        completed: false,
      };
      return {
        ...prev,
        followUps: [newTask, ...prev.followUps],
        students: prev.students.map((s) =>
          s.id === studentId
            ? {
                ...s,
                status: 'Follow-up Due',
                journeyStatus:
                  s.journeyStatus === 'Referred' || s.journeyStatus === 'Appointment Scheduled'
                    ? 'Appointment Scheduled'
                    : 'Follow-up Due',
              }
            : s
        ),
        studentNotifications: [
          {
            id: `SN-${Date.now().toString().slice(-4)}`,
            studentId,
            title: 'Mentor Follow-up Scheduled',
            message: `${student.mentorName} scheduled a follow-up check-in for ${dueDate}: ${actionRequired.trim()}`,
            timestamp: ts,
            type: 'followup',
            read: false,
          },
          ...prev.studentNotifications,
        ],
        lastUpdatedAt: ts,
      };
    });
    showToast(`Follow-up scheduled for ${dueDate}.`);
  };

  const toggleFollowUpComplete = (followUpId: string) => {
    const ts = `Today, ${nowLabel()}`;
    setState((prev) => {
      const target = prev.followUps.find((f) => f.id === followUpId);
      if (!target) return prev;
      const nowDone = !target.completed;
      return {
        ...prev,
        followUps: prev.followUps.map((f) =>
          f.id === followUpId
            ? { ...f, completed: nowDone, completedAt: nowDone ? ts : undefined }
            : f
        ),
        students: prev.students.map((s) => {
          if (s.id !== target.studentId) return s;
          return updateStudentJourney(
            s,
            {
              followup: {
                done: nowDone,
                timestamp: nowDone ? ts : undefined,
                detail: nowDone
                  ? `Completed: ${target.note || target.actionRequired}`
                  : undefined,
              },
            },
            nowDone ? 'Completed' : 'Follow-up Due',
            nowDone ? 'Completed' : 'Follow-up Due'
          );
        }),
        supportRequests: prev.supportRequests.map((r) =>
          r.studentId === target.studentId
            ? { ...r, status: nowDone ? 'Completed' : 'Follow-up Due' }
            : r
        ),
        studentNotifications: nowDone
          ? [
              {
                id: `SN-${Date.now().toString().slice(-4)}`,
                studentId: target.studentId,
                title: 'Support Follow-up Completed',
                message: `Your mentor confirmed follow-up progress. SANKETRA remains here whenever you need support.`,
                timestamp: ts,
                type: 'followup',
                read: false,
              },
              ...prev.studentNotifications,
            ]
          : prev.studentNotifications,
        lastUpdatedAt: ts,
      };
    });
    showToast('Follow-up completion updated.');
  };

  const rescheduleFollowUp = (followUpId: string, newDate: string) => {
    setState((prev) => ({
      ...prev,
      followUps: prev.followUps.map((f) =>
        f.id === followUpId ? { ...f, dueDate: newDate } : f
      ),
      lastUpdatedAt: `Today, ${nowLabel()}`,
    }));
    showToast(`Follow-up rescheduled to ${newDate}.`);
  };

  const updateRuleConfig = (config: PrototypeRuleConfig) => {
    setState((prev) => ({ ...prev, ruleConfig: config, lastUpdatedAt: `Today, ${nowLabel()}` }));
    showToast('Prototype rule thresholds updated.');
  };

  const resetDemoData = () => {
    const fresh = createSeedData();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore
    }
    setState(fresh);
    setPreselectedSupportCategory(null);
    showToast('Demo data reset to original 8 fictional student profiles & initial Rahul scenario.');
  };

  return (
    <SanketraContext.Provider
      value={{
        state,
        activeStudent,
        selectedMentorStudent,
        toastMessage,
        clearToast: () => setToastMessage(null),
        setScreenMode,
        loginAsStudent,
        loginAsMentor,
        logoutToHero,
        setActiveRole,
        setStudentNav,
        setMentorNav,
        setActiveStudentId,
        setSelectedMentorStudentId,
        setSelectedNotificationId,
        preselectedSupportCategory,
        setPreselectedSupportCategory,
        submitCheckIn,
        submitSupportRequest,
        updateConsent,
        markStudentNotificationRead,
        markNotificationReviewed,
        recordMentorInteraction,
        createDepartmentReferral,
        acknowledgeReferral,
        scheduleAppointment,
        saveFollowUp,
        toggleFollowUpComplete,
        rescheduleFollowUp,
        updateRuleConfig,
        resetDemoData,
      }}
    >
      {children}
    </SanketraContext.Provider>
  );
};

export function useSanketra() {
  const ctx = useContext(SanketraContext);
  if (!ctx) throw new Error('useSanketra must be used inside SanketraProvider');
  return ctx;
}
