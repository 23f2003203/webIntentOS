import React from 'react';

export default function DashboardCard({ label, value, hint, icon: Icon, accent = 'indigo' }) {
  const accentMap = {
    indigo: 'bg-[#5B67F1]/10 text-[#5B67F1]',
    violet: 'bg-[#8B5CF6]/10 text-[#8B5CF6]',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    slate: 'bg-slate-100 text-[#172033]',
  };

  return (
    <div className="os-card p-5 hover:border-[#D5DFEE]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="micro-label">{label}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-[#172033]">{value}</p>
          {hint && <p className="mt-1 text-xs text-[#64748B]">{hint}</p>}
        </div>
        {Icon && (
          <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${accentMap[accent] || accentMap.indigo}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
