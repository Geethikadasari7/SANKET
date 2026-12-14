import React from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FileHeart,
  HelpCircle,
  TrendingDown,
  User,
} from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';
import { MoodBadge, StatusBadge } from '../../components/StatusBadge';

export const StudentHome: React.FC = () => {
  const { state, activeStudent, setStudentNav } = useSanketra();

  const completedSteps = activeStudent.journeySteps.filter((s) => s.done).length;
  const latestCheckIn = state.checkIns.find((c) => c.studentId === activeStudent.id);

  return (
    <div className="space-y-6">
      {/* Welcome Card */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 border-t-4 border-t-[#0D9488] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F2FC] text-[#1F4E79] text-xs font-semibold">
            <User className="w-3.5 h-3.5" />
            Assigned Mentor: {activeStudent.mentorName}
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#1F4E79]">
            Good morning, {activeStudent.name.split(' ')[0]}!
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Your wellbeing matters. Take a minute to share how things feel, or ask a campus office for help anytime.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setStudentNav('checkin')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0b7e73] text-white font-semibold text-sm shadow-sm transition"
            >
              <FileHeart className="w-4 h-4" />
              Complete Wellbeing Check-in
            </button>
            <button
              type="button"
              onClick={() => setStudentNav('request-support')}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#E8F2FC] hover:bg-[#d6e7fa] text-[#1F4E79] font-semibold text-sm transition"
            >
              <HelpCircle className="w-4 h-4" />
              Ask for Help Directly
            </button>
          </div>
        </div>

        {/* Profile Pill Summary */}
        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 min-w-[235px] space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Latest Mood</span>
            <MoodBadge mood={latestCheckIn?.mood ?? activeStudent.latestMood} />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Department</span>
            <strong className="text-[#1F4E79]">{activeStudent.programme}</strong>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Support Status</span>
            <StatusBadge status={activeStudent.journeyStatus} />
          </div>
        </div>
      </section>

      {/* Colorful 3-Card Engagement Snapshot */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-base font-semibold text-[#1F4E79]">
            Your Recent Pattern vs. Your Usual Routine
          </h2>
          <button
            type="button"
            onClick={() => setStudentNav('wellbeing')}
            className="text-xs font-semibold text-[#0D9488] hover:underline inline-flex items-center gap-1"
          >
            View Charts <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 border-l-4 border-l-[#2980B9] shadow-sm space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Attendance</span>
              {activeStudent.attendanceRecent < activeStudent.attendanceBaseline ? (
                <TrendingDown className="w-4 h-4 text-[#C0392B]" />
              ) : (
                <Activity className="w-4 h-4 text-[#2980B9]" />
              )}
            </div>
            <p className="font-heading text-2xl font-bold text-[#2980B9]">
              {activeStudent.attendanceRecent}%
            </p>
            <p className="text-xs text-slate-500">Usually {activeStudent.attendanceBaseline}%</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 border-l-4 border-l-[#D97706] shadow-sm space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Assignments Submitted</span>
              <Activity className="w-4 h-4 text-[#D97706]" />
            </div>
            <p className="font-heading text-2xl font-bold text-[#D97706]">
              {activeStudent.assignmentsRecent}/{activeStudent.assignmentsTotal}
            </p>
            <p className="text-xs text-slate-500">
              Usually {activeStudent.assignmentsPrev}/{activeStudent.assignmentsTotal}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 border-l-4 border-l-[#7D3C98] shadow-sm space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Mentoring Sessions</span>
              <Activity className="w-4 h-4 text-[#7D3C98]" />
            </div>
            <p className="font-heading text-2xl font-bold text-[#7D3C98]">
              {activeStudent.mentoringRecent}/{activeStudent.mentoringTotal}
            </p>
            <p className="text-xs text-slate-500">
              Usually {activeStudent.mentoringPrev}/{activeStudent.mentoringTotal}
            </p>
          </div>
        </div>
      </section>

      {/* Support Progress Banner */}
      <section className="bg-gradient-to-r from-[#E4F7F4] to-[#E8F2FC] rounded-2xl p-5 border border-[#A7E5DF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
          <div>
            <h3 className="font-heading font-semibold text-sm sm:text-base text-[#1F4E79]">
              {completedSteps >= 4
                ? 'Your support journey is progressing. Your mentor is here to help.'
                : completedSteps > 0
                  ? `${completedSteps} of ${activeStudent.journeySteps.length} support steps active (${activeStudent.journeyStatus})`
                  : 'No active support request yet'}
            </h3>
            <p className="text-xs text-slate-700 mt-0.5">
              See when your mentor reviews your note, books your session, or updates your progress.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setStudentNav('journey')}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#1F4E79] border border-[#BBD6F2] text-xs sm:text-sm font-semibold hover:bg-slate-50 transition shrink-0"
        >
          Open Support Progress
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    </div>
  );
};
