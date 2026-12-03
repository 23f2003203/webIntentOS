import React from 'react';
import { Wallet, ArrowUpRight, ArrowDownLeft, Plus } from 'lucide-react';
import { formatINR } from '../utils/formatters';

export default function WalletBalanceCard({ wallet, transactionCount = 0, onTopupClick = null }) {
  return (
    <div className="os-card p-6 bg-gradient-to-br from-white via-white to-[#F5F7FF] relative overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="micro-label">Demo Wallet Balance</span>
            <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700">
              SIMULATED DEMO MONEY
            </span>
          </div>
          <p className="mt-2.5 text-3xl sm:text-4xl font-semibold tracking-tight text-[#172033]">
            {formatINR(wallet?.balance || 0)}
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Hackathon sandbox wallet • {transactionCount} recorded ledger entries
          </p>
        </div>

        {onTopupClick && (
          <button onClick={onTopupClick} className="os-btn-primary text-xs">
            <Plus className="h-3.5 w-3.5" />
            Add Demo Money
          </button>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-[#E8EDF4]">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <ArrowDownLeft className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[#64748B]">Total Credited</p>
            <p className="text-sm font-semibold text-[#172033]">{formatINR(wallet?.totalCredited || 0)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <ArrowUpRight className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[#64748B]">Total Debited</p>
            <p className="text-sm font-semibold text-[#172033]">{formatINR(wallet?.totalDebited || 0)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 col-span-2 sm:col-span-1">
          <div className="h-8 w-8 rounded-lg bg-[#5B67F1]/10 text-[#5B67F1] flex items-center justify-center">
            <Wallet className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-wider text-[#64748B]">Currency</p>
            <p className="text-sm font-semibold text-[#172033]">{wallet?.currency || 'INR'} (Demo)</p>
          </div>
        </div>
      </div>
    </div>
  );
}
