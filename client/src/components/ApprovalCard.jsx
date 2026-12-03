import React, { useState } from 'react';
import { ShieldCheck, X, SlidersHorizontal, AlertTriangle, Clock, Wallet } from 'lucide-react';
import AgentStatusBadge from './AgentStatusBadge';
import { formatINR, formatDateTime } from '../utils/formatters';

const RISK_STYLES = {
  LOW: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
  HIGH: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function ApprovalCard({
  approval,
  walletBalance,
  onApprove,
  onReject,
  onModify,
  busy = false,
}) {
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const isPending = approval.status === 'Pending';
  const isPayment = approval.actionType === 'EXECUTE_PAYMENT';
  const insufficient = isPayment && typeof walletBalance === 'number' && walletBalance < approval.amount;
  const modifiable = ['ADD_TO_CART', 'SELECT_FLIGHT', 'SELECT_HOTEL'].includes(approval.actionType);

  return (
    <div className="os-card p-5 border-[#E8EDF4] hover:border-[#D5DFEE]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#5B67F1]/10 px-2 py-0.5 text-[11px] font-semibold text-[#5B67F1]">
              {approval.agentName}
            </span>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${RISK_STYLES[approval.riskLevel] || RISK_STYLES.MEDIUM}`}>
              {approval.riskLevel} RISK
            </span>
            <AgentStatusBadge status={approval.status} />
          </div>
          <h3 className="mt-2 text-sm font-semibold text-[#172033]">{approval.title}</h3>
          <p className="mt-1 text-xs text-[#64748B] leading-relaxed">{approval.description}</p>
        </div>

        {approval.amount > 0 && (
          <div className="text-right">
            <p className="micro-label">Amount</p>
            <p className="text-lg font-semibold text-[#172033]">{formatINR(approval.amount)}</p>
            {typeof walletBalance === 'number' && (
              <p className={`text-[11px] flex items-center justify-end gap-1 mt-0.5 ${insufficient ? 'text-red-600 font-medium' : 'text-[#64748B]'}`}>
                <Wallet className="h-3 w-3" />
                Wallet: {formatINR(walletBalance)}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-xl bg-[#F8FAFC] border border-[#E8EDF4] p-3 text-xs">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-[#64748B]">Workflow</span>
          <p className="font-medium text-[#172033] line-clamp-1">
            {approval.workflowId?.name || 'Action Workflow'}
          </p>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-wider text-[#64748B]">Provider / Merchant</span>
          <p className="font-medium text-[#172033] line-clamp-1">{approval.providerOrMerchant}</p>
        </div>
        <div>
          <span className="text-[10px] uppercase tracking-wider text-[#64748B]">Expires</span>
          <p className="font-medium text-[#172033] flex items-center gap-1">
            <Clock className="h-3 w-3 text-[#64748B]" />
            {formatDateTime(approval.expiresAt)}
          </p>
        </div>
      </div>

      {insufficient && isPending && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50/80 px-3.5 py-2.5 text-xs text-red-700 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Insufficient Demo Wallet balance. You need {formatINR(approval.amount - walletBalance)} more to authorize this payment.
          </span>
        </div>
      )}

      {isPending && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F1F5F9]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onApprove(approval)}
              disabled={busy}
              className="os-btn-primary text-xs px-4 py-2"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {busy ? 'Executing...' : 'Approve & Execute'}
            </button>

            {modifiable && onModify && (
              <button
                onClick={() => onModify(approval)}
                disabled={busy}
                className="os-btn-secondary text-xs px-3.5 py-2"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Modify
              </button>
            )}

            <button
              onClick={() => setShowRejectInput((v) => !v)}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
              Reject
            </button>
          </div>
          <span className="text-[11px] text-[#64748B]">
            v{approval.workflowVersion} • {approval.actionType}
          </span>
        </div>
      )}

      {showRejectInput && isPending && (
        <div className="mt-3 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Reason for rejection (optional)"
            className="os-input text-xs py-2"
          />
          <button
            onClick={() => {
              onReject(approval, rejectReason || 'Rejected by user');
              setShowRejectInput(false);
            }}
            disabled={busy}
            className="rounded-full bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700 shrink-0"
          >
            Confirm Reject
          </button>
        </div>
      )}
    </div>
  );
}
