import React from 'react';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { formatINR, formatDateTime } from '../utils/formatters';

export default function TransactionTable({ transactions = [], onSelect = null }) {
  return (
    <div className="os-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E8EDF4] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              <th className="py-3 px-4">Transaction ID</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4">Agent</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9] text-xs">
            {transactions.map((tx) => {
              const isCredit = tx.type === 'CREDIT';
              const isPending = tx.status === 'PENDING';
              return (
                <tr
                  key={tx._id || tx.transactionId}
                  onClick={() => onSelect && onSelect(tx)}
                  className={`transition-colors ${onSelect ? 'cursor-pointer hover:bg-[#F8FAFC]' : ''}`}
                >
                  <td className="py-3.5 px-4 font-mono text-[11px] font-medium text-[#172033]">
                    {tx.transactionId}
                  </td>
                  <td className="py-3.5 px-4 text-[#64748B] whitespace-nowrap">
                    {formatDateTime(tx.createdAt)}
                  </td>
                  <td className="py-3.5 px-4 text-[#172033] max-w-xs truncate">{tx.description}</td>
                  <td className="py-3.5 px-4 text-[#64748B]">{tx.agentName || 'Wallet Service'}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isPending
                          ? 'bg-slate-100 text-slate-600'
                          : isCredit
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="h-3 w-3" />
                      ) : (
                        <ArrowUpRight className="h-3 w-3" />
                      )}
                      {tx.type}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        tx.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : tx.status === 'PENDING'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {tx.status}
                    </span>
                  </td>
                  <td
                    className={`py-3.5 px-4 text-right font-semibold whitespace-nowrap ${
                      isPending ? 'text-[#64748B]' : isCredit ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {isCredit ? '+' : '-'}
                    {formatINR(tx.amount)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
