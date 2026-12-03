import React from 'react';
import { Inbox } from 'lucide-react';

export default function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', description = '', action = null }) {
  return (
    <div className="os-card p-10 text-center flex flex-col items-center justify-center">
      <div className="h-12 w-12 rounded-2xl bg-[#F8FAFC] border border-[#E8EDF4] flex items-center justify-center text-[#64748B] mb-3.5">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-[#172033]">{title}</h3>
      {description && <p className="text-xs text-[#64748B] mt-1 max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
