import React, { useState } from 'react';
import { ArrowRight, Inbox } from 'lucide-react';
import { useSanketra } from '../../context/SanketraContext';
import { StatusBadge } from '../../components/StatusBadge';

export const MentorSupportRequests: React.FC = () => {
  const { state, setSelectedMentorStudentId, setMentorNav } = useSanketra();
  const [filterCat, setFilterCat] = useState<string>('ALL');

  const items = state.supportRequests.filter(
    (r) => filterCat === 'ALL' || r.category === filterCat
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#153F3B]">
            Student Support Requests
          </h1>
          <p className="text-sm text-[#718078] mt-1">
            Direct requests and check-in requests routed immediately—even when attendance is steady.
          </p>
        </div>

        <select
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
          className="rounded-xl border border-[#DCEBE0] bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-[#153F3B]"
        >
          <option value="ALL">All Categories ({state.supportRequests.length})</option>
          <option value="Academic Support">Academic Support</option>
          <option value="Financial Aid">Financial Aid</option>
          <option value="Counselling & Wellbeing">Counselling & Wellbeing</option>
          <option value="Student Welfare">Student Welfare</option>
        </select>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-[#DCEBE0] text-center space-y-2">
          <Inbox className="w-8 h-8 text-[#A9C5AE] mx-auto" />
          <p className="font-heading font-semibold text-[#153F3B]">No matching requests</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {items.map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-2xl p-5 border border-[#DCEBE0] shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#153F3B] text-white">
                    #{req.confirmationCode}
                  </span>
                  <h2 className="font-heading font-semibold text-base text-[#153F3B]">
                    {req.studentName}
                  </h2>
                  <span className="text-xs text-[#718078]">({req.studentId})</span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#DCEBE0] text-[#153F3B]">
                    {req.category}
                  </span>
                  <span className="text-xs text-[#718078]">· {req.source}</span>
                </div>
                <p className="text-sm text-[#263431]">{req.description}</p>
                <p className="text-xs text-[#718078]">
                  Preferred: <strong>{req.preferredMethod}</strong> ({req.preferredTime}) · Received {req.createdAt}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <StatusBadge status={req.status} />
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMentorStudentId(req.studentId);
                    setMentorNav('students');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#153F3B] hover:bg-[#1F5650] text-white text-xs font-semibold transition"
                >
                  Open Student & Act
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
