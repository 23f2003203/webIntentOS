import React from 'react';

const STATUS_CLASSES = {
  Available: 'bg-slate-100 text-slate-700 border-slate-200',
  Working: 'bg-[#5B67F1]/10 text-[#5B67F1] border-[#5B67F1]/25',
  'Awaiting Approval': 'bg-amber-50 text-amber-700 border-amber-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Failed: 'bg-red-50 text-red-700 border-red-200',
  Pending: 'bg-slate-100 text-slate-600 border-slate-200',
  Running: 'bg-[#5B67F1]/10 text-[#5B67F1] border-[#5B67F1]/25',
  Paused: 'bg-amber-50 text-amber-700 border-amber-200',
  Cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
  Approved: 'bg-blue-50 text-blue-700 border-blue-200',
  Executed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
  Expired: 'bg-slate-100 text-slate-500 border-slate-200',
};

export default function AgentStatusBadge({ status }) {
  const cls = STATUS_CLASSES[status] || STATUS_CLASSES.Available;
  const isPulse = status === 'Working' || status === 'Running' || status === 'Awaiting Approval';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${cls}`}>
      <span
        className={`h-1.5 w-1.5 rounded-full bg-current ${isPulse ? 'animate-pulse' : ''}`}
      />
      {status}
    </span>
  );
}
