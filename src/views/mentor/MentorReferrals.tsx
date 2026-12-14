import React, { useState } from 'react';
import { Calendar, CheckCircle2, Plus, Send } from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';
import { DEPARTMENT_DEFAULT_CONTACTS } from '../../data/seedData';
import { SupportDepartment } from '../../types/sanketra';
import { StatusBadge } from '../../components/StatusBadge';

export const MentorReferrals: React.FC = () => {
  const {
    state,
    createDepartmentReferral,
    acknowledgeReferral,
    scheduleAppointment,
    saveFollowUp,
    toggleFollowUpComplete,
    rescheduleFollowUp,
  } = useSanketra();

  const [tab, setTab] = useState<'referrals' | 'followups'>('referrals');
  const [studentId, setStudentId] = useState(state.selectedMentorStudentId || 'STU2026-001');
  const [dept, setDept] = useState<SupportDepartment>('Academic Support');
  const [reason, setReason] = useState('');
  const [date, setDate] = useState('2026-12-16');
  const [time, setTime] = useState('11:00 AM');
  const [fuAction, setFuAction] = useState('');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#1F4E79]">
            Referrals & Follow-ups
          </h1>
          <p className="text-sm text-slate-500">
            Track campus department handoffs, appointments, and ongoing student follow-ups.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-white border border-slate-200 shadow-sm self-start">
          <button
            type="button"
            onClick={() => setTab('referrals')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
              tab === 'referrals' ? 'bg-[#1F4E79] text-white' : 'text-slate-600'
            }`}
          >
            Department Referrals ({state.referrals.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('followups')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
              tab === 'followups' ? 'bg-[#0D9488] text-white' : 'text-slate-600'
            }`}
          >
            Follow-up Schedule ({state.followUps.length})
          </button>
        </div>
      </div>

      {tab === 'referrals' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!reason.trim()) return;
              createDepartmentReferral({
                studentId,
                department: dept,
                reason,
                summary: reason,
                consentConfirmed: true,
                assignedContact: DEPARTMENT_DEFAULT_CONTACTS[dept],
              });
              setReason('');
            }}
            className="lg:col-span-5 bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3.5"
          >
            <h2 className="font-heading font-bold text-base text-[#1F4E79]">
              Create Referral
            </h2>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.id})
                </option>
              ))}
            </select>
            <select
              value={dept}
              onChange={(e) => setDept(e.target.value as SupportDepartment)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            >
              <option value="Academic Support">Academic Support</option>
              <option value="Financial Aid">Financial Aid</option>
              <option value="Counselling & Wellbeing">Counselling & Wellbeing</option>
              <option value="Student Welfare">Student Welfare</option>
            </select>
            <input
              required
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Short reason for referral..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#1F4E79] text-white text-sm font-semibold"
            >
              <Send className="w-4 h-4" />
              Send Referral
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {state.referrals.map((ref) => (
              <div
                key={ref.id}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-heading font-bold text-base text-[#1F4E79]">
                      {ref.studentName} → {ref.department}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {ref.reason} · {ref.assignedContact}
                    </p>
                  </div>
                  <StatusBadge status={ref.appointmentStatus} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  {!ref.acknowledged ? (
                    <button
                      type="button"
                      onClick={() => acknowledgeReferral(ref.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#E4F7F4] text-[#0D9488] text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Confirm Received
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#16A05D]">
                      ✓ Received ({ref.acknowledgedAt})
                    </span>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="date"
                      value={ref.appointmentDate || date}
                      onChange={(e) => setDate(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                    />
                    <input
                      type="text"
                      value={ref.appointmentTime || time}
                      onChange={(e) => setTime(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs w-20"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        scheduleAppointment({
                          referralId: ref.id,
                          date: ref.appointmentDate || date,
                          time: ref.appointmentTime || time,
                          appointmentStatus: 'Scheduled',
                        })
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0D9488] text-white text-xs font-semibold"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Book Slot
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!fuAction.trim()) return;
              saveFollowUp({
                studentId,
                dueDate: date,
                actionRequired: fuAction,
                note: '',
              });
              setFuAction('');
            }}
            className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-3"
          >
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm"
            >
              {state.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm"
            />
            <input
              required
              type="text"
              value={fuAction}
              onChange={(e) => setFuAction(e.target.value)}
              placeholder="Follow-up action..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#16A05D] text-white text-xs sm:text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </form>

          <div className="space-y-2.5">
            {state.followUps.map((fu) => (
              <div
                key={fu.id}
                className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-sm text-[#1F4E79]">
                    {fu.studentName} · {fu.actionRequired}
                  </p>
                  <p className="text-xs text-slate-500">
                    Due {fu.dueDate} {fu.note ? `· ${fu.note}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={fu.dueDate}
                    onChange={(e) => rescheduleFollowUp(fu.id, e.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => toggleFollowUpComplete(fu.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                      fu.completed
                        ? 'bg-[#E6F4EA] text-[#16A05D]'
                        : 'bg-[#1F4E79] text-white'
                    }`}
                  >
                    {fu.completed ? '✓ Completed' : 'Mark Done'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
