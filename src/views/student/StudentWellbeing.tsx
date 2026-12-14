import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info, Shield } from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';
import { MoodBadge } from '../../components/StatusBadge';

export const StudentWellbeing: React.FC = () => {
  const { state, activeStudent } = useSanketra();
  const checkIns = state.checkIns.filter((c) => c.studentId === activeStudent.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#1F4E79]">
          My Engagement Trends
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Your activity trends help your mentor see when extra support might feel helpful.
        </p>
      </div>

      <div className="rounded-2xl bg-[#E8F2FC] border border-[#BBD6F2] p-4 flex items-start gap-3 text-sm text-[#1F4E79]">
        <Info className="w-5 h-5 shrink-0 mt-0.5" />
        <p>
          <strong>Personal Baseline Only (Never Peer Comparison):</strong> Compares your recent weeks only with your own normal baseline ({activeStudent.attendanceBaseline}% attendance). Zero risk scores or diagnoses.
        </p>
      </div>

      {!activeStudent.consent.authorisedEngagementTrends ? (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex items-start gap-3">
          <Shield className="w-5 h-5 text-[#1F4E79] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-heading font-semibold text-[#1F4E79]">
              Engagement Trend Comparisons Paused
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              You turned off authorised engagement trends under Privacy. Direct help requests still work anytime.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
            <div>
              <h2 className="font-heading font-semibold text-[#1F4E79]">
                Attendance vs. Personal Baseline
              </h2>
              <p className="text-xs text-slate-500">
                Baseline: {activeStudent.attendanceBaseline}% · Recent: {activeStudent.attendanceRecent}% (Demo)
              </p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={activeStudent.weeklyHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} unit="%" />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="baselineAttendance"
                    name="Your Usual Baseline"
                    stroke="#0D9488"
                    strokeDasharray="5 5"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="attendance"
                    name="Observed Attendance %"
                    stroke="#2980B9"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#2980B9' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
            <div>
              <h2 className="font-heading font-semibold text-[#1F4E79]">
                Assignment & Mentoring Participation
              </h2>
              <p className="text-xs text-slate-500">
                Assignments: {activeStudent.assignmentsRecent}/{activeStudent.assignmentsTotal} · Mentoring: {activeStudent.mentoringRecent}/{activeStudent.mentoringTotal}
              </p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeStudent.weeklyHistory}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748B' }} unit="%" />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="assignments"
                    name="Assignments %"
                    fill="#D97706"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="mentoring"
                    name="Mentoring %"
                    fill="#7D3C98"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
        <h2 className="font-heading font-semibold text-[#1F4E79]">
          Check-in History
        </h2>
        {checkIns.length === 0 ? (
          <p className="text-sm text-slate-500">No check-ins recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {checkIns.map((c) => (
              <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <MoodBadge mood={c.mood} />
                    <span className="text-xs text-slate-500">{c.date}</span>
                    {c.concerns.map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  {c.note && <p className="text-sm text-slate-700">“{c.note}”</p>}
                </div>
                <span className="text-xs text-slate-500">
                  {c.sharedWithMentor ? 'Shared with Mentor' : 'Private Only'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
