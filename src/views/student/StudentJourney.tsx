import React from 'react';
import { Bell, Calendar, CheckCircle2, CircleDot, Clock, HeartHandshake } from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';
import { StatusBadge } from '../../components/StatusBadge';

export const StudentJourney: React.FC = () => {
  const { state, activeStudent, markStudentNotificationRead, setStudentNav } = useSanketra();

  const myReferrals = state.referrals.filter((r) => r.studentId === activeStudent.id);
  const myNotifs = state.studentNotifications.filter((n) => n.studentId === activeStudent.id);
  const completedStepsCount = activeStudent.journeySteps.filter((s) => s.done).length;
  const progressPct = Math.round(
    (completedStepsCount / activeStudent.journeySteps.length) * 100
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#1F4E79]">Support Progress</h1>
          <p className="text-sm text-slate-500">
            Follow every step from your check-in to your appointment and follow-up.
          </p>
        </div>
        <StatusBadge status={activeStudent.journeyStatus} />
      </div>

      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#E4F7F4] text-[#0D9488] flex items-center justify-center shrink-0">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-[#1F4E79]">
                {completedStepsCount >= 4
                  ? 'Your support journey is progressing. Your mentor is here to help.'
                  : completedStepsCount > 0
                    ? `${activeStudent.mentorName} is reviewing how best to support you.`
                    : 'No active support request yet'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {completedStepsCount} of {activeStudent.journeySteps.length} stages completed ({progressPct}%)
              </p>
            </div>
          </div>
          {completedStepsCount === 0 && (
            <button
              type="button"
              onClick={() => setStudentNav('checkin')}
              className="px-4 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-semibold shrink-0"
            >
              Start Check-in
            </button>
          )}
        </div>

        <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#2980B9] via-[#0D9488] to-[#16A05D] rounded-full transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
          <h2 className="font-heading font-semibold text-base text-[#1F4E79] mb-4">
            Step-by-Step Timeline
          </h2>
          <div className="space-y-3">
            {activeStudent.journeySteps.map((step, idx) => {
              const isNext = !step.done && (idx === 0 || activeStudent.journeySteps[idx - 1].done);
              return (
                <div
                  key={step.key}
                  className={`p-3.5 rounded-2xl border flex items-start gap-3 ${
                    step.done
                      ? 'bg-[#E6F4EA]/70 border-[#A7DFB9]'
                      : isNext
                        ? 'bg-[#E8F2FC] border-[#BBD6F2]'
                        : 'bg-white border-slate-200'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      step.done
                        ? 'bg-[#16A05D] text-white'
                        : isNext
                          ? 'bg-[#2980B9] text-white'
                          : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {step.done ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : isNext ? (
                      <CircleDot className="w-4 h-4" />
                    ) : (
                      <Clock className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm text-[#1F4E79]">
                        {idx + 1}. {step.label}
                      </p>
                      <span className="text-[11px] text-slate-500">
                        {step.done ? step.timestamp ?? 'Done' : isNext ? 'Next' : 'Pending'}
                      </span>
                    </div>
                    {step.detail && (
                      <p className="text-xs text-slate-700 mt-0.5">{step.detail}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          {myReferrals.length > 0 && (
            <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-[#1F4E79]">
                <Calendar className="w-4 h-4" />
                <h3 className="font-heading font-semibold text-sm">Connected Support Office</h3>
              </div>
              {myReferrals.map((ref) => (
                <div key={ref.id} className="p-3.5 rounded-2xl bg-[#E8F2FC]/60 border border-[#BBD6F2] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-[#1F4E79]">{ref.department}</strong>
                    <StatusBadge status={ref.appointmentStatus} />
                  </div>
                  <p className="text-xs text-slate-700">{ref.reason}</p>
                  {ref.acknowledged && (
                    <p className="text-xs font-medium text-[#16A05D]">
                      ✓ Office confirmed ({ref.acknowledgedAt})
                    </p>
                  )}
                  {ref.appointmentDate && (
                    <p className="text-xs font-bold text-[#1F4E79] pt-1">
                      Appointment: {ref.appointmentDate} at {ref.appointmentTime}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-[#1F4E79]">
              <Bell className="w-4 h-4" />
              <h3 className="font-heading font-semibold text-sm">Recent Updates</h3>
            </div>
            {myNotifs.length === 0 ? (
              <p className="text-xs text-slate-500">No updates yet.</p>
            ) : (
              <div className="space-y-2.5">
                {myNotifs.slice(0, 4).map((n) => (
                  <div
                    key={n.id}
                    className={`p-3 rounded-2xl border text-xs space-y-1 ${
                      n.read ? 'bg-slate-50 border-slate-200' : 'bg-[#E4F7F4]/60 border-[#A7E5DF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-[#1F4E79]">{n.title}</strong>
                      {!n.read && (
                        <button
                          type="button"
                          onClick={() => markStudentNotificationRead(n.id)}
                          className="text-[11px] font-semibold text-[#0D9488] underline"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                    <p className="text-slate-700">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
