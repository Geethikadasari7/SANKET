import React, { useState } from 'react';
import { Calendar, CheckCircle2, Plus } from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';
import { StatusBadge } from '../../components/StatusBadge';

export const MentorCalendar: React.FC = () => {
  const { state, saveFollowUp, toggleFollowUpComplete, rescheduleFollowUp } = useSanketra();

  const [studentId, setStudentId] = useState(state.selectedMentorStudentId || 'STU2026-001');
  const [dueDate, setDueDate] = useState('2026-12-19');
  const [actionRequired, setActionRequired] = useState('');
  const [note, setNote] = useState('');
  const [rescheduleDates, setRescheduleDates] = useState<Record<string, string>>({});

  const sortedFollowUps = [...state.followUps].sort((a, b) =>
    a.dueDate.localeCompare(b.dueDate)
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionRequired.trim()) return;
    saveFollowUp({
      studentId,
      dueDate,
      actionRequired,
      note,
    });
    setActionRequired('');
    setNote('');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#153F3B]">
          Follow-up Calendar
        </h1>
        <p className="text-sm text-[#718078] mt-1">
          Ensure continuous support through scheduled mentor follow-ups and verified completion.
        </p>
      </div>

      {/* Add Follow-up Bar */}
      <form
        onSubmit={handleAdd}
        className="bg-white rounded-3xl p-5 border border-[#DCEBE0] shadow-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
      >
        <label className="space-y-1 text-xs font-semibold text-[#153F3B]">
          <span>Student</span>
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="w-full rounded-xl border border-[#DCEBE0] bg-[#F7F5EF] px-3 py-2 text-sm font-normal"
          >
            {state.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-xs font-semibold text-[#153F3B]">
          <span>Follow-up Date</span>
          <input
            type="date"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full rounded-xl border border-[#DCEBE0] bg-[#F7F5EF] px-3 py-2 text-sm font-normal"
          />
        </label>

        <label className="space-y-1 text-xs font-semibold text-[#153F3B]">
          <span>Action Required *</span>
          <input
            type="text"
            required
            value={actionRequired}
            onChange={(e) => setActionRequired(e.target.value)}
            placeholder="e.g., Confirm attendance & comfort"
            className="w-full rounded-xl border border-[#DCEBE0] bg-[#F7F5EF] px-3 py-2 text-sm font-normal"
          />
        </label>

        <label className="space-y-1 text-xs font-semibold text-[#153F3B]">
          <span>Note</span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional context..."
            className="w-full rounded-xl border border-[#DCEBE0] bg-[#F7F5EF] px-3 py-2 text-sm font-normal"
          />
        </label>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#153F3B] hover:bg-[#1F5650] text-white text-xs sm:text-sm font-semibold transition"
        >
          <Plus className="w-4 h-4" />
          Add Follow-up
        </button>
      </form>

      {/* Follow-up Cards */}
      <div className="space-y-3">
        {sortedFollowUps.map((fu) => (
          <div
            key={fu.id}
            className={`rounded-2xl p-5 border shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4 ${
              fu.completed
                ? 'bg-[#EFF6F1]/70 border-[#A9C5AE]'
                : 'bg-white border-[#DCEBE0]'
            }`}
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#DCEBE0] text-[#153F3B] flex flex-col items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-heading font-bold text-base text-[#153F3B]">
                    {fu.studentName}
                  </h2>
                  <span className="text-xs font-semibold text-[#153F3B] bg-[#F7F5EF] px-2.5 py-0.5 rounded-full border border-[#DCEBE0]">
                    Due: {fu.dueDate}
                  </span>
                  {fu.department && (
                    <span className="text-xs text-[#718078]">· {fu.department}</span>
                  )}
                </div>
                <p className="text-sm font-medium text-[#263431]">{fu.actionRequired}</p>
                {fu.note && <p className="text-xs text-[#718078]">{fu.note}</p>}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <StatusBadge status={fu.completed ? 'Completed' : 'Follow-up Due'} />
              <input
                type="date"
                value={rescheduleDates[fu.id] ?? fu.dueDate}
                onChange={(e) => {
                  const v = e.target.value;
                  setRescheduleDates((prev) => ({ ...prev, [fu.id]: v }));
                  if (v) rescheduleFollowUp(fu.id, v);
                }}
                aria-label="Reschedule date"
                className="rounded-xl border border-[#DCEBE0] bg-[#F7F5EF] px-2.5 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() => toggleFollowUpComplete(fu.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  fu.completed
                    ? 'bg-white border border-[#A9C5AE] text-[#153F3B]'
                    : 'bg-[#153F3B] text-white hover:bg-[#1F5650]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {fu.completed ? 'Completed' : 'Mark Complete'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
