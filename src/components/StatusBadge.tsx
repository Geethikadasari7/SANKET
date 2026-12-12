import React from 'react';
import { MoodOption, WorkflowStatus } from '../types/database';

export const StatusBadge: React.FC<{
  status: WorkflowStatus | string;
}> = ({ status }) => {
  const styles: Record<string, string> = {
    New: 'bg-[#F0E8F8] text-[#204F78] border border-[#D8C5EC]',
    Reviewed: 'bg-[#E8F2FC] text-[#2879B5] border border-[#C3DCF4]',
    Contacted: 'bg-[#DFF4EA] text-[#159A91] border border-[#B5E5D0]',
    'Follow-up Scheduled': 'bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]',
    Referred: 'bg-[#E6EEF6] text-[#204F78] border border-[#BDCEE2]',
    Resolved: 'bg-[#DFF4EA] text-[#117A72] border border-[#A5DEC4]',
    Scheduled: 'bg-[#E8F2FC] text-[#2879B5] border border-[#C3DCF4]',
    Completed: 'bg-[#DFF4EA] text-[#117A72] border border-[#A5DEC4]',
    Rescheduled: 'bg-[#F0E8F8] text-[#204F78] border border-[#D8C5EC]',
    Cancelled: 'bg-slate-100 text-slate-600 border border-slate-200',
    pending: 'bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]',
    approved: 'bg-[#DFF4EA] text-[#117A72] border border-[#A5DEC4]',
    rejected: 'bg-slate-100 text-slate-700 border border-slate-300',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
        styles[status] ?? 'bg-slate-100 text-slate-700 border border-slate-200'
      }`}
    >
      {status}
    </span>
  );
};

export const MoodBadge: React.FC<{ mood?: MoodOption | string }> = ({ mood }) => {
  if (!mood) return <span className="text-xs text-slate-500">No check-in yet</span>;
  const styles: Record<string, string> = {
    Great: 'bg-[#DFF4EA] text-[#117A72] border border-[#A5DEC4]',
    Good: 'bg-[#E6F7F5] text-[#159A91] border border-[#B2E6DF]',
    Okay: 'bg-[#E8F2FC] text-[#2879B5] border border-[#C3DCF4]',
    Stressed: 'bg-[#FEF6E6] text-[#9A6300] border border-[#F5DDA9]',
    Overwhelmed: 'bg-[#F0E8F8] text-[#204F78] border border-[#D8C5EC]',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
        styles[mood] ?? 'bg-slate-100 text-slate-700 border border-slate-200'
      }`}
    >
      {mood}
    </span>
  );
};
