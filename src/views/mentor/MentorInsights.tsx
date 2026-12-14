import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Lock, ShieldCheck } from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';
import { SupportDepartment } from '../../types/sanketra';

const CATEGORIES: SupportDepartment[] = [
  'Academic Support',
  'Financial Aid',
  'Counselling & Wellbeing',
  'Student Welfare',
];

export const MentorInsights: React.FC = () => {
  const { state } = useSanketra();

  const consentedStudentIds = new Set(
    state.students.filter((s) => s.consent.aggregatedInsights).map((s) => s.id)
  );

  const consentedRequests = state.supportRequests.filter((r) =>
    consentedStudentIds.has(r.studentId)
  );

  const categoryCounts = CATEGORIES.map((cat) => ({
    shortName: cat,
    requests: consentedRequests.filter((r) => r.category === cat).length,
    referrals: state.referrals.filter(
      (ref) => ref.department === cat && consentedStudentIds.has(ref.studentId)
    ).length,
  }));

  const pendingReferrals = state.referrals.filter((r) => !r.acknowledged).length;
  const completedFollowUps = state.followUps.filter((f) => f.completed).length;
  const reviewedNotifs = state.mentorNotifications.filter((n) => n.reviewed).length;
  const avgDemoReviewMins = reviewedNotifs > 0 ? 18 : 24;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#1F4E79]">
            Aggregate Campus Summary
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Department support demand overview — zero individual student names shown.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#E8F2FC] text-[#1F4E79]">
          <ShieldCheck className="w-4 h-4" />
          Demonstration Aggregate Data
        </span>
      </div>

      <div className="rounded-2xl bg-[#E8F2FC] border border-[#BBD6F2] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#1F4E79]">
        <Lock className="w-5 h-5 shrink-0 mt-0.5" />
        <p>
          <strong>Privacy-Preserving Totals Only:</strong> Includes only students who enabled optional aggregate analytics ({consentedStudentIds.size}/{state.students.length} demo records).
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 border-t-4 border-t-[#2980B9] shadow-sm">
          <p className="text-xs text-slate-500 font-medium">Total Requests (Consented)</p>
          <p className="font-heading text-3xl font-bold text-[#2980B9] mt-2">
            {consentedRequests.length}
          </p>
          <p className="text-xs text-slate-400 mt-1">Demo dataset</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 border-t-4 border-t-[#D97706] shadow-sm">
          <p className="text-xs text-slate-500 font-medium">Pending Confirmations</p>
          <p className="font-heading text-3xl font-bold text-[#D97706] mt-2">
            {pendingReferrals}
          </p>
          <p className="text-xs text-slate-400 mt-1">Awaiting office receipt</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 border-t-4 border-t-[#16A05D] shadow-sm">
          <p className="text-xs text-slate-500 font-medium">Completed Follow-ups</p>
          <p className="font-heading text-3xl font-bold text-[#16A05D] mt-2">
            {completedFollowUps}
          </p>
          <p className="text-xs text-slate-400 mt-1">Verified mentor closures</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 border-t-4 border-t-[#7D3C98] shadow-sm">
          <p className="text-xs text-slate-500 font-medium">Avg. Review Time (Demo)</p>
          <p className="font-heading text-3xl font-bold text-[#7D3C98] mt-2">
            {avgDemoReviewMins} min
          </p>
          <p className="text-xs text-slate-400 mt-1">Illustrative metric</p>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#1F4E79]" />
          <h2 className="font-heading text-lg font-semibold text-[#1F4E79]">
            Requests & Referrals by Campus Office (Demo Aggregate)
          </h2>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryCounts}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="shortName" tick={{ fontSize: 12, fill: '#263431' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
              <Tooltip />
              <Bar dataKey="requests" name="Support Requests" fill="#1F4E79" radius={[8, 8, 0, 0]} />
              <Bar dataKey="referrals" name="Department Referrals" fill="#0D9488" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
