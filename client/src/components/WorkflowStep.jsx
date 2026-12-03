import React from 'react';
import { CheckCircle2, Clock, Loader2, ShieldAlert, XCircle, Circle } from 'lucide-react';
import { formatDateTime } from '../utils/formatters';

export default function WorkflowStep({ step, isLast }) {
  const getIcon = () => {
    switch (step.status) {
      case 'Completed':
        return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
      case 'Running':
        return <Loader2 className="h-4 w-4 text-[#5B67F1] animate-spin" />;
      case 'Awaiting Approval':
        return <ShieldAlert className="h-4 w-4 text-amber-600" />;
      case 'Failed':
        return <XCircle className="h-4 w-4 text-red-600" />;
      case 'Pending':
      default:
        return <Circle className="h-3.5 w-3.5 text-[#CBD5E1]" />;
    }
  };

  return (
    <div className="relative flex gap-3 pb-4 last:pb-0">
      {!isLast && (
        <div className="absolute left-[11px] top-6 bottom-0 w-px bg-[#E8EDF4]" />
      )}
      <div className="relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white border border-[#E8EDF4]">
        {getIcon()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#172033]">{step.title}</span>
            <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-medium text-[#475569]">
              {step.agent}
            </span>
          </div>
          <span className="flex items-center gap-1 text-[10px] text-[#94A3B8]">
            <Clock className="h-3 w-3" />
            {formatDateTime(step.timestamp)}
          </span>
        </div>
        {step.description && (
          <p className="mt-0.5 text-xs text-[#64748B]">{step.description}</p>
        )}
        {step.error && (
          <p className="mt-1 rounded-lg bg-red-50 border border-red-200 px-2.5 py-1 text-[11px] text-red-700">
            {step.error}
          </p>
        )}
      </div>
    </div>
  );
}
