import React, { useState } from 'react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';
import { StatusBadge } from '../../components/StatusBadge';

export const MentorOverview: React.FC = () => {
  const {
    state,
    setMentorNav,
    setSelectedMentorStudentId,
    setSelectedNotificationId,
    markNotificationReviewed,
    updateRuleConfig,
  } = useSanketra();

  const [showRules, setShowRules] = useState(false);

  const unreviewedCount = state.mentorNotifications.filter((n) => !n.reviewed).length;
  const openFollowUps = state.followUps.filter((f) => !f.completed).length;
  const completedActions =
    state.interactions.length + state.followUps.filter((f) => f.completed).length;

  const openStudentPlan = (studentId: string, notifId?: string) => {
    setSelectedMentorStudentId(studentId);
    if (notifId) setSelectedNotificationId(notifId);
    setMentorNav('students');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#1F4E79]">Priority Queue</h1>
          <p className="text-sm text-slate-500">
            Students needing a human check-in first, explained in plain language.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowRules(!showRules)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#1F4E79] hover:bg-slate-50"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          {showRules ? 'Hide Alert Rules' : 'How Alerts Work'}
        </button>
      </div>

      {showRules && (
        <div className="bg-white rounded-2xl p-5 border border-[#BBD6F2] shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading font-semibold text-sm text-[#1F4E79]">
              Configurable Prototype Rules (Not Clinically Validated)
            </h2>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#E8F2FC] text-[#1F4E79] font-medium">
              Personal Baseline Only
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Alerts compare a student only against their own normal routine—never against classmates—or route immediately when a student asks for support.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="font-semibold text-[#1F4E79]">Attendance Drop (%)</span>
              <input
                type="number"
                min={5}
                max={50}
                value={state.ruleConfig.attendanceDropThresholdPct}
                onChange={(e) =>
                  updateRuleConfig({
                    ...state.ruleConfig,
                    attendanceDropThresholdPct: Number(e.target.value) || 15,
                  })
                }
                className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
              />
            </label>
            <label className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="font-semibold text-[#1F4E79]">Assignment Drop (count)</span>
              <input
                type="number"
                min={1}
                max={6}
                value={state.ruleConfig.assignmentDropThresholdCount}
                onChange={(e) =>
                  updateRuleConfig({
                    ...state.ruleConfig,
                    assignmentDropThresholdCount: Number(e.target.value) || 2,
                  })
                }
                className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
              />
            </label>
            <label className="bg-slate-50 p-3 rounded-xl border border-slate-200">
              <span className="font-semibold text-[#1F4E79]">Mentoring Drop (sessions)</span>
              <input
                type="number"
                min={1}
                max={4}
                value={state.ruleConfig.mentoringDropThresholdCount}
                onChange={(e) =>
                  updateRuleConfig({
                    ...state.ruleConfig,
                    mentoringDropThresholdCount: Number(e.target.value) || 2,
                  })
                }
                className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold"
              />
            </label>
          </div>
        </div>
      )}

      {/* 4 Colorful Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 border-t-4 border-t-[#2980B9] shadow-sm">
          <p className="text-xs text-slate-500">Assigned Students</p>
          <p className="font-heading text-2xl font-bold text-[#1F4E79] mt-1">
            {state.students.length}
          </p>
        </div>

        <div className="bg-[#FDECEA]/60 rounded-2xl p-4 sm:p-5 border border-[#F5C6C2] border-t-4 border-t-[#C0392B] shadow-sm">
          <p className="text-xs text-[#C0392B] font-semibold">Alerts Waiting</p>
          <p className="font-heading text-2xl font-bold text-[#C0392B] mt-1">
            {unreviewedCount}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 border-t-4 border-t-[#D97706] shadow-sm">
          <p className="text-xs text-slate-500">Open Follow-ups</p>
          <p className="font-heading text-2xl font-bold text-[#D97706] mt-1">
            {openFollowUps}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 border-t-4 border-t-[#16A05D] shadow-sm">
          <p className="text-xs text-slate-500">Completed Actions</p>
          <p className="font-heading text-2xl font-bold text-[#16A05D] mt-1">
            {completedActions}
          </p>
        </div>
      </div>

      {/* Explainable Alerts */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-base font-semibold text-[#1F4E79] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#C0392B]" />
            Explainable Mentor Alerts ({state.mentorNotifications.length})
          </h2>
          <button
            type="button"
            onClick={() => setMentorNav('students')}
            className="text-xs font-semibold text-[#0D9488] hover:underline"
          >
            Browse All {state.students.length} Students →
          </button>
        </div>

        <div className="space-y-3">
          {state.mentorNotifications.map((notif) => {
            const st = state.students.find((s) => s.id === notif.studentId);
            return (
              <div
                key={notif.id}
                className={`rounded-2xl p-5 border shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                  notif.reviewed
                    ? 'bg-white border-slate-200'
                    : 'bg-white border-l-4 border-l-[#C0392B] border-y-slate-200 border-r-slate-200'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading font-bold text-base text-[#1F4E79]">
                      {notif.studentName}
                    </h3>
                    {st && <StatusBadge status={st.status} />}
                    <span className="text-xs text-slate-500">
                      {notif.triggerType} · {notif.noticedAt}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700">{notif.summary}</p>

                  <ul className="list-disc pl-5 text-xs text-slate-500 space-y-0.5">
                    {notif.reasons.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {!notif.reviewed && (
                    <button
                      type="button"
                      onClick={() => markNotificationReviewed(notif.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E4F7F4] hover:bg-[#ccf0ec] text-[#0D9488] text-xs font-semibold transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Mark Reviewed
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openStudentPlan(notif.studentId, notif.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1F4E79] hover:bg-[#173c5e] text-white text-xs sm:text-sm font-semibold transition"
                  >
                    <span>Open & Help {notif.studentName.split(' ')[0]}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
