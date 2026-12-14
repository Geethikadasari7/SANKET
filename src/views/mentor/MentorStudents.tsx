import React, { useMemo, useState } from 'react';
import {
  BarChart2,
  Calendar,
  CheckCircle2,
  EyeOff,
  MessageSquare,
  Search,
  Send,
  UserCheck,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useSanketra } from '../../context/SanketraContext';
import { DEPARTMENT_DEFAULT_CONTACTS } from '../../data/seedData';
import { evaluateStudentSignals } from '../../engine/rulesEngine';
import { ContactOutcome, SupportDepartment } from '../../types/sanketra';
import { MoodBadge, StatusBadge } from '../../components/StatusBadge';

export const MentorStudents: React.FC = () => {
  const {
    state,
    selectedMentorStudent,
    setSelectedMentorStudentId,
    markNotificationReviewed,
    recordMentorInteraction,
    createDepartmentReferral,
    acknowledgeReferral,
    scheduleAppointment,
    saveFollowUp,
    toggleFollowUpComplete,
  } = useSanketra();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showChart, setShowChart] = useState(false);
  const [step, setStep] = useState<'contact' | 'refer' | 'appointment' | 'followup'>('contact');

  const [outcome, setOutcome] = useState<ContactOutcome>('Accepted contact');
  const [contactSummary, setContactSummary] = useState('');
  const [referralDept, setReferralDept] = useState<SupportDepartment>('Academic Support');
  const [referralReason, setReferralReason] = useState('');
  const [referralConsent, setReferralConsent] = useState(true);
  const [apptDate, setApptDate] = useState('2026-12-16');
  const [apptTime, setApptTime] = useState('11:00 AM');
  const [fuDate, setFuDate] = useState('2026-12-19');
  const [fuAction, setFuAction] = useState('Check-in after Academic Support visit');
  const [fuNote, setFuNote] = useState('');

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.students.filter((st) => {
      const okQ =
        !q ||
        st.name.toLowerCase().includes(q) ||
        st.id.toLowerCase().includes(q) ||
        st.programme.toLowerCase().includes(q);
      const okS = statusFilter === 'ALL' || st.status === statusFilter;
      return okQ && okS;
    });
  }, [state.students, search, statusFilter]);

  const student = selectedMentorStudent;
  const unreviewedNotif = state.mentorNotifications.find(
    (n) => n.studentId === student.id && !n.reviewed
  );
  const latestCheckIn = state.checkIns.find((c) => c.studentId === student.id);
  const studentReferrals = state.referrals.filter((r) => r.studentId === student.id);
  const studentFollowUps = state.followUps.filter((f) => f.studentId === student.id);
  const studentInteractions = state.interactions.filter((i) => i.studentId === student.id);

  const ruleEval = evaluateStudentSignals(student, state.ruleConfig, {
    requestedContact: student.supportRequested,
    mood: student.latestMood,
    concerns:
      student.latestConcern && student.latestConcern !== 'None' ? [student.latestConcern] : [],
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#1F4E79]">Student Action Plan</h1>
        <p className="text-sm text-slate-500">
          Pick a student, review why SANKETRA flagged them, and follow Steps 1 to 4.
        </p>
      </div>

      {/* Top Student Picker */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or ID..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2980B9]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm text-slate-700"
          >
            <option value="ALL">All Students ({state.students.length})</option>
            <option value="New Notification">New Notification</option>
            <option value="New Support Request">New Support Request</option>
            <option value="Awaiting Review">Awaiting Review</option>
            <option value="Contact Needed">Contact Needed</option>
            <option value="Contacted">Contacted</option>
            <option value="Referral Pending">Referral Pending</option>
            <option value="Follow-up Due">Follow-up Due</option>
            <option value="Monitor Context">Monitor Context</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {filteredStudents.map((st) => {
            const active = st.id === student.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setSelectedMentorStudentId(st.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#1F4E79] text-white border-[#1F4E79]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-[#E8F2FC]'
                }`}
              >
                <span>{st.name}</span>
                <span
                  className={`w-2 h-2 rounded-full ${
                    st.status === 'No Action Required' || st.status === 'Completed'
                      ? 'bg-[#16A05D]'
                      : st.status === 'New Notification'
                        ? 'bg-[#C0392B]'
                        : 'bg-[#D97706]'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Student Workspace */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 border-t-4 border-t-[#1F4E79] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#1F4E79] text-white font-heading font-bold text-lg flex items-center justify-center">
              {student.avatarInitials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-xl font-bold text-[#1F4E79]">{student.name}</h2>
                <StatusBadge status={student.status} />
              </div>
              <p className="text-xs sm:text-sm text-slate-500">
                {student.id} · {student.programme} · {student.year} · Mentor: {student.mentorName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {unreviewedNotif && (
              <button
                type="button"
                onClick={() => markNotificationReviewed(unreviewedNotif.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E4F7F4] text-[#0D9488] text-xs font-semibold hover:bg-[#ccf0ec]"
              >
                <CheckCircle2 className="w-4 h-4" />
                Mark Reviewed
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowChart(!showChart)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-[#1F4E79] text-xs font-semibold hover:bg-[#E8F2FC]"
            >
              <BarChart2 className="w-4 h-4" />
              {showChart ? 'Hide Chart' : 'Show Trend Chart'}
            </button>
          </div>
        </div>

        {/* 3 Comparison Cards */}
        {student.consent.authorisedEngagementTrends ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="rounded-2xl bg-[#E8F2FC]/50 p-4 border border-[#BBD6F2]">
              <p className="text-xs text-slate-600">Attendance</p>
              <p className="font-heading text-2xl font-bold text-[#2980B9] mt-0.5">
                {student.attendanceRecent}%
              </p>
              <p className="text-xs text-slate-500">Usual baseline: {student.attendanceBaseline}%</p>
            </div>
            <div className="rounded-2xl bg-[#FEF5E4]/60 p-4 border border-[#F8DDA9]">
              <p className="text-xs text-slate-600">Assignments Submitted</p>
              <p className="font-heading text-2xl font-bold text-[#D97706] mt-0.5">
                {student.assignmentsRecent}/{student.assignmentsTotal}
              </p>
              <p className="text-xs text-slate-500">
                Previous pace: {student.assignmentsPrev}/{student.assignmentsTotal}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F4EBFA]/60 p-4 border border-[#DFC7EE]">
              <p className="text-xs text-slate-600">Mentoring Participation</p>
              <p className="font-heading text-2xl font-bold text-[#7D3C98] mt-0.5">
                {student.mentoringRecent}/{student.mentoringTotal}
              </p>
              <p className="text-xs text-slate-500">
                Previous pace: {student.mentoringPrev}/{student.mentoringTotal}
              </p>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-2 text-xs text-slate-500">
            <EyeOff className="w-4 h-4 text-[#1F4E79]" />
            <span>Student paused engagement trend sharing in Privacy settings.</span>
          </div>
        )}

        {showChart && student.consent.authorisedEngagementTrends && (
          <div className="h-56 w-full bg-slate-50 rounded-2xl p-4 border border-slate-200">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={student.weeklyHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} unit="%" />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line
                  type="monotone"
                  dataKey="baselineAttendance"
                  name="Personal Baseline %"
                  stroke="#0D9488"
                  strokeDasharray="4 4"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="attendance"
                  name="Attendance %"
                  stroke="#2980B9"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Why Flagged & Check-in Context */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#E8F2FC]/60 border border-[#BBD6F2] p-4 space-y-2">
            <h3 className="font-heading font-semibold text-sm text-[#1F4E79]">
              Why {student.name.split(' ')[0]} was flagged for review
            </h3>
            <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
              {ruleEval.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
            <p className="text-[11px] text-[#1F4E79] font-medium pt-1">
              Not a diagnosis or risk score—just a cue for a supportive human conversation.
            </p>
          </div>

          <div className="rounded-2xl bg-[#F4EBFA]/50 border border-[#DFC7EE] p-4 space-y-2">
            <h3 className="font-heading font-semibold text-sm text-[#7D3C98]">
              Latest Voluntary Check-in
            </h3>
            {student.consent.shareCheckInWithMentor ? (
              <div className="space-y-1.5 text-xs sm:text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <MoodBadge mood={latestCheckIn?.mood ?? student.latestMood} />
                  {student.latestConcern && student.latestConcern !== 'None' && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs bg-white border border-[#DFC7EE] text-[#7D3C98] font-medium">
                      {student.latestConcern}
                    </span>
                  )}
                </div>
                {latestCheckIn?.note && (
                  <p className="text-slate-700 italic">“{latestCheckIn.note}”</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Check-in notes kept private per student's consent settings.
              </p>
            )}
          </div>
        </div>

        {/* Guided 4-Step Action Bar */}
        <div className="pt-2 border-t border-slate-100 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'contact', label: '1. Record Talk', icon: MessageSquare, activeCol: 'bg-[#7D3C98] border-[#7D3C98]' },
              { id: 'refer', label: '2. Refer Office', icon: Send, activeCol: 'bg-[#2980B9] border-[#2980B9]' },
              { id: 'appointment', label: '3. Confirm & Book', icon: Calendar, activeCol: 'bg-[#0D9488] border-[#0D9488]' },
              { id: 'followup', label: '4. Set Follow-up', icon: UserCheck, activeCol: 'bg-[#16A05D] border-[#16A05D]' },
            ].map((item) => {
              const Icon = item.icon;
              const active = step === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStep(item.id as typeof step)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold border transition ${
                    active
                      ? `${item.activeCol} text-white`
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {step === 'contact' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!contactSummary.trim()) return;
                recordMentorInteraction({
                  studentId: student.id,
                  summary: contactSummary,
                  outcome,
                });
                setContactSummary('');
                setStep('refer');
              }}
              className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-xs font-semibold text-[#1F4E79] space-y-1">
                  <span>Contact Result</span>
                  <select
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value as ContactOutcome)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal"
                  >
                    <option value="Accepted contact">Accepted contact</option>
                    <option value="Declined contact">Declined contact</option>
                    <option value="No response yet">No response yet</option>
                  </select>
                </label>
              </div>
              <label className="block text-xs font-semibold text-[#1F4E79] space-y-1">
                <span>What did you & {student.name.split(' ')[0]} discuss? *</span>
                <textarea
                  required
                  rows={2}
                  value={contactSummary}
                  onChange={(e) => setContactSummary(e.target.value)}
                  placeholder={`e.g., Mentor spoke with ${student.name.split(' ')[0]}. Workload and personal duties feel heavy right now.`}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-normal"
                />
              </label>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#7D3C98] text-white text-xs sm:text-sm font-semibold"
                >
                  Save & Next Step →
                </button>
              </div>
            </form>
          )}

          {step === 'refer' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!referralReason.trim()) return;
                createDepartmentReferral({
                  studentId: student.id,
                  department: referralDept,
                  reason: referralReason,
                  summary: referralReason,
                  consentConfirmed: referralConsent,
                  assignedContact: DEPARTMENT_DEFAULT_CONTACTS[referralDept],
                });
                setReferralReason('');
                setStep('appointment');
              }}
              className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-3"
            >
              <label className="block text-xs font-semibold text-[#1F4E79] space-y-1">
                <span>Choose Support Office</span>
                <select
                  value={referralDept}
                  onChange={(e) => setReferralDept(e.target.value as SupportDepartment)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-normal"
                >
                  <option value="Academic Support">Academic Support</option>
                  <option value="Financial Aid">Financial Aid</option>
                  <option value="Counselling & Wellbeing">Counselling & Wellbeing</option>
                  <option value="Student Welfare">Student Welfare</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-[#1F4E79] space-y-1">
                <span>Short Referral Note *</span>
                <input
                  required
                  type="text"
                  value={referralReason}
                  onChange={(e) => setReferralReason(e.target.value)}
                  placeholder="e.g., Needs academic planning discussion and coursework guidance."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-normal"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={referralConsent}
                  onChange={(e) => setReferralConsent(e.target.checked)}
                  className="w-4 h-4 accent-[#2980B9]"
                />
                <span>Student agreed to this referral</span>
              </label>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#2980B9] text-white text-xs sm:text-sm font-semibold"
                >
                  Create Referral & Next Step →
                </button>
              </div>
            </form>
          )}

          {step === 'appointment' && (
            <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-3">
              {studentReferrals.length === 0 ? (
                <div className="flex items-center justify-between text-xs sm:text-sm text-slate-500">
                  <span>Create a referral in Step 2 first.</span>
                  <button
                    type="button"
                    onClick={() => setStep('refer')}
                    className="px-3.5 py-1.5 rounded-xl bg-[#2980B9] text-white text-xs font-semibold"
                  >
                    Go to Step 2
                  </button>
                </div>
              ) : (
                studentReferrals.map((ref) => (
                  <div key={ref.id} className="bg-white rounded-xl p-4 border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm text-[#1F4E79]">{ref.department}</p>
                        <p className="text-xs text-slate-500">{ref.reason}</p>
                      </div>
                      {!ref.acknowledged ? (
                        <button
                          type="button"
                          onClick={() => acknowledgeReferral(ref.id)}
                          className="px-3 py-1.5 rounded-xl bg-[#E4F7F4] text-[#0D9488] text-xs font-semibold"
                        >
                          Confirm Office Received
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-[#16A05D]">
                          ✓ Confirmed ({ref.acknowledgedAt})
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="date"
                        value={apptDate}
                        onChange={(e) => setApptDate(e.target.value)}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                      />
                      <input
                        type="text"
                        value={apptTime}
                        onChange={(e) => setApptTime(e.target.value)}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          scheduleAppointment({
                            referralId: ref.id,
                            date: apptDate,
                            time: apptTime,
                            appointmentStatus: 'Scheduled',
                          });
                          setStep('followup');
                        }}
                        className="rounded-xl bg-[#0D9488] text-white text-xs font-semibold px-3 py-2"
                      >
                        Book & Next Step →
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {step === 'followup' && (
            <div className="bg-slate-50 rounded-2xl p-4 sm:p-5 border border-slate-200 space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!fuAction.trim()) return;
                  saveFollowUp({
                    studentId: student.id,
                    dueDate: fuDate,
                    actionRequired: fuAction,
                    note: fuNote,
                    department: studentReferrals[0]?.department,
                    referralId: studentReferrals[0]?.id,
                  });
                  setFuNote('');
                }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
              >
                <label className="text-xs font-semibold text-[#1F4E79] space-y-1">
                  <span>Follow-up Date</span>
                  <input
                    type="date"
                    value={fuDate}
                    onChange={(e) => setFuDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-normal"
                  />
                </label>
                <label className="text-xs font-semibold text-[#1F4E79] space-y-1">
                  <span>Check-in Action *</span>
                  <input
                    type="text"
                    required
                    value={fuAction}
                    onChange={(e) => setFuAction(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-normal"
                  />
                </label>
                <button
                  type="submit"
                  className="rounded-xl bg-[#16A05D] text-white text-xs font-semibold py-2.5 px-4"
                >
                  Save Follow-up Date
                </button>
              </form>

              {studentFollowUps.map((fu) => (
                <div
                  key={fu.id}
                  className="bg-white rounded-xl p-3 border border-slate-200 flex items-center justify-between text-xs"
                >
                  <span>
                    <strong>{fu.dueDate}</strong> · {fu.actionRequired}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleFollowUpComplete(fu.id)}
                    className={`px-3 py-1 rounded-lg font-semibold ${
                      fu.completed
                        ? 'bg-[#E6F4EA] text-[#16A05D]'
                        : 'bg-[#1F4E79] text-white'
                    }`}
                  >
                    {fu.completed ? '✓ Completed' : 'Mark Done'}
                  </button>
                </div>
              ))}
            </div>
          )}

          {studentInteractions.length > 0 && (
            <div className="text-xs text-slate-500 space-y-1 pt-1">
              <p className="font-semibold text-[#1F4E79]">Recent Conversation Log:</p>
              {studentInteractions.map((i) => (
                <p key={i.id}>
                  • <strong>{i.date}</strong> ({i.outcome}): {i.summary}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
