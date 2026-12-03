import React from 'react';
import { ShoppingBag, Plane, Building2, CreditCard, Clock } from 'lucide-react';
import AgentStatusBadge from './AgentStatusBadge';
import { formatTimeAgo } from '../utils/formatters';

const AGENT_ICONS = {
  'Shopping Agent': { icon: ShoppingBag, bg: 'bg-[#5B67F1]/10 text-[#5B67F1]' },
  'Flight Agent': { icon: Plane, bg: 'bg-sky-50 text-sky-600' },
  'Hotel Agent': { icon: Building2, bg: 'bg-[#8B5CF6]/10 text-[#8B5CF6]' },
  'Payment Agent': { icon: CreditCard, bg: 'bg-emerald-50 text-emerald-600' },
};

export default function AgentCard({ agent, onAction = null, actionLabel = 'Inspect' }) {
  const meta = AGENT_ICONS[agent.name] || AGENT_ICONS['Shopping Agent'];
  const Icon = meta.icon;

  return (
    <div className="os-card p-5 flex flex-col justify-between gap-4 hover:border-[#D5DFEE]">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${meta.bg}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#172033]">{agent.name}</h3>
              <p className="text-[11px] text-[#64748B]">{agent.role}</p>
            </div>
          </div>
          <AgentStatusBadge status={agent.status} />
        </div>

        <p className="mt-3 text-xs text-[#64748B] leading-relaxed">{agent.description}</p>

        <div className="mt-3 rounded-xl bg-[#F8FAFC] border border-[#E8EDF4] px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Current Activity</p>
          <p className="text-xs font-medium text-[#172033] mt-0.5 line-clamp-1">
            {agent.currentActivity || 'Ready'}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9] text-xs text-[#64748B]">
        <div className="flex items-center gap-3">
          <span>
            <strong className="text-[#172033]">{agent.completedTasks || 0}</strong> tasks
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatTimeAgo(agent.lastActiveAt)}
          </span>
        </div>
        {onAction && (
          <button
            onClick={() => onAction(agent)}
            className="text-xs font-medium text-[#5B67F1] hover:text-[#434EDB]"
          >
            {actionLabel} →
          </button>
        )}
      </div>
    </div>
  );
}
