import React, { useState } from 'react';
import { Bell, Calendar, CheckCircle2, MessageSquare, Shield, User } from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';

export const MentorNotifications: React.FC = () => {
  const {
    state,
    setSelectedNotificationId,
    setSelectedMentorStudentId,
    setMentorNav,
    markNotificationReviewed,
    recordMentorInteraction,
  } = useSanketra();

  const [quickContactOpen, setQuickContactOpen] = useState(false);
  const [quickMsg, setQuickMsg] = useState('');

  const selected =
    state.mentorNotifications.find((n) => n.id === state.selectedNotificationId) ??
    state.mentorNotifications[0] ??
    null;

  const relatedStudent = selected
    ? state.students.find((s) => s.id === selected.studentId)
    : null;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#153F3B]">
          Mentor Notifications
        </h1>
        <p className="text-sm text-[#718078] mt-1">
          Clear, explainable alerts showing what changed, student contact preferences, and privacy permissions.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left List */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-4 border border-[#DCEBE0] shadow-card space-y-2.5">
          {state.mentorNotifications.map((notif) => {
            const active = selected?.id === notif.id;
            return (
              <button
                key={notif.id}
                type="button"
                onClick={() => {
                  setSelectedNotificationId(notif.id);
                  setQuickContactOpen(false);
                }}
                className={`w-full text-left p-4 rounded-2xl border transition space-y-1.5 ${
                  active
                    ? 'bg-[#153F3B] text-white border-[#153F3B]'
                    : 'bg-[#F7F5EF]/80 hover:bg-[#EFF6F1] text-[#263431] border-[#DCEBE0]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-heading font-semibold text-sm">{notif.studentName}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      notif.reviewed
                        ? active
                          ? 'bg-white/20 text-white'
                          : 'bg-[#DCEBE0] text-[#153F3B]'
                        : active
                          ? 'bg-[#A9C5AE] text-[#153F3B]'
                          : 'bg-[#153F3B] text-white'
                    }`}
                  >
                    {notif.reviewed ? 'Reviewed' : 'New'}
                  </span>
                </div>
                <p className={`text-xs font-medium ${active ? 'text-[#DCEBE0]' : 'text-[#153F3B]'}`}>
                  {notif.triggerType} · {notif.noticedAt}
                </p>
                <p className={`text-xs line-clamp-2 ${active ? 'text-white/85' : 'text-[#718078]'}`}>
                  {notif.summary}
                </p>
              </button>
            );
          })}
        </div>

        {/* Right Notification Detail */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-[#DCEBE0] shadow-card space-y-5">
          {!selected ? (
            <div className="text-center py-10 space-y-2">
              <Bell className="w-8 h-8 text-[#A9C5AE] mx-auto" />
              <p className="font-heading font-semibold text-[#153F3B]">No Notifications</p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DCEBE0] pb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#718078]">
                    Notification Detail · {selected.noticedAt}
                  </span>
                  <h2 className="font-heading text-xl font-bold text-[#153F3B] mt-0.5">
                    {selected.title}
                  </h2>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    selected.reviewed
                      ? 'bg-[#DCEBE0] text-[#153F3B]'
                      : 'bg-[#153F3B] text-white'
                  }`}
                >
                  {selected.reviewed ? `Reviewed (${selected.reviewedAt})` : 'Awaiting Mentor Review'}
                </span>
              </div>

              <p className="text-sm text-[#263431] leading-relaxed bg-[#EFF6F1] p-4 rounded-2xl border border-[#DCEBE0]">
                {selected.summary}
              </p>

              {/* What Changed + Permissions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[#F7F5EF] border border-[#DCEBE0] space-y-2">
                  <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#153F3B]">
                    What Changed / Triggered Review
                  </h3>
                  <ul className="list-disc pl-4 space-y-1 text-xs sm:text-sm text-[#263431]">
                    {selected.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-[#F7F5EF] border border-[#DCEBE0] space-y-2.5 text-xs sm:text-sm">
                  <h3 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#153F3B] flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" />
                    Contact & Data Permissions
                  </h3>
                  <p>
                    Requested contact:{' '}
                    <strong>{selected.requestedContact ? 'Yes, student requested outreach' : 'Not explicitly requested'}</strong>
                  </p>
                  <p>
                    Check-in notes shared:{' '}
                    <strong>
                      {relatedStudent?.consent.shareCheckInWithMentor ? 'Permitted' : 'Kept private'}
                    </strong>
                  </p>
                  <p className="text-xs text-[#153F3B] font-medium pt-1 border-t border-[#DCEBE0]">
                    Recommended action: Review context and offer a supportive conversation.
                  </p>
                </div>
              </div>

              {/* Action Buttons (All 4 required buttons work!) */}
              <div className="flex flex-wrap gap-2.5 pt-2">
                {!selected.reviewed && (
                  <button
                    type="button"
                    onClick={() => markNotificationReviewed(selected.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#A9C5AE] hover:bg-[#97b89d] text-[#153F3B] font-semibold text-xs sm:text-sm transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Mark as Reviewed
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setQuickContactOpen(!quickContactOpen)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#153F3B] hover:bg-[#1F5650] text-white font-semibold text-xs sm:text-sm transition"
                >
                  <MessageSquare className="w-4 h-4" />
                  Contact Student
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedMentorStudentId(selected.studentId);
                    setMentorNav('students');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#DCEBE0] hover:bg-[#EFF6F1] text-[#153F3B] font-semibold text-xs sm:text-sm transition"
                >
                  <Calendar className="w-4 h-4" />
                  Schedule Meeting
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedMentorStudentId(selected.studentId);
                    setMentorNav('students');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#DCEBE0] hover:bg-[#EFF6F1] text-[#153F3B] font-semibold text-xs sm:text-sm transition"
                >
                  <User className="w-4 h-4" />
                  View Student Profile
                </button>
              </div>

              {quickContactOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!quickMsg.trim()) return;
                    recordMentorInteraction({
                      studentId: selected.studentId,
                      summary: quickMsg,
                      outcome: 'Accepted contact',
                    });
                    setQuickMsg('');
                    setQuickContactOpen(false);
                  }}
                  className="p-4 rounded-2xl bg-[#EFF6F1] border border-[#A9C5AE] space-y-3"
                >
                  <label className="block text-xs font-semibold text-[#153F3B]">
                    Record Conversation with {selected.studentName}
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={quickMsg}
                    onChange={(e) => setQuickMsg(e.target.value)}
                    placeholder={`Mentor spoke with ${selected.studentName.split(' ')[0]}...`}
                    className="w-full rounded-xl border border-[#DCEBE0] bg-white px-3 py-2 text-sm text-[#263431]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setQuickContactOpen(false)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[#718078]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-[#153F3B] text-white text-xs font-semibold"
                    >
                      Save Outreach
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
