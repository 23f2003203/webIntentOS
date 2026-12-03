import React from 'react';

export default function LoadingState({ rows = 3, label = 'Loading...' }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs font-medium text-[#64748B]">
        <span className="h-2 w-2 rounded-full bg-[#5B67F1] animate-pulse" />
        <span>{label}</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="os-card p-5 space-y-3 animate-pulse">
            <div className="h-3 w-24 rounded bg-[#E8EDF4]" />
            <div className="h-6 w-3/4 rounded bg-[#F1F5F9]" />
            <div className="h-3 w-1/2 rounded bg-[#F1F5F9]" />
          </div>
        ))}
      </div>
    </div>
  );
}
