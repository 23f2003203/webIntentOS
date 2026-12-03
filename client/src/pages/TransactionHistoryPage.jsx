import React, { useState, useEffect, useCallback } from 'react';
import { Search, Download, Receipt, X } from 'lucide-react';
import api from '../services/api';
import TransactionTable from '../components/TransactionTable';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { formatINR, formatDateTime } from '../utils/formatters';

export default function TransactionHistoryPage() {
  const [transactions, setTransactions] = useState([]);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [selectedTx, setSelectedTx] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTransactions = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/wallet/transactions', {
        params: {
          search: search || undefined,
          type: type !== 'ALL' ? type : undefined,
          status: status !== 'ALL' ? status : undefined,
        },
      });
      setTransactions(res.data.data.transactions || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load transaction ledger');
    } finally {
      setLoading(false);
    }
  }, [search, type, status]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const handleDownloadCSV = () => {
    if (!transactions.length) return;
    const header = ['TransactionID', 'Date', 'Type', 'AmountINR', 'Status', 'Agent', 'Description', 'BalanceAfter'];
    const rows = transactions.map((t) => [
      t.transactionId,
      new Date(t.createdAt).toISOString(),
      t.type,
      t.amount,
      t.status,
      t.agentName || '',
      `"${(t.description || '').replace(/"/g, '""')}"`,
      t.balanceAfter,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `webintentos_demo_ledger_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="os-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="h-3.5 w-3.5 text-[#94A3B8] absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, description, agent..."
              className="os-input pl-8 text-xs"
            />
          </div>

          <select value={type} onChange={(e) => setType(e.target.value)} className="os-input text-xs w-36">
            <option value="ALL">All Types</option>
            <option value="CREDIT">Credits</option>
            <option value="DEBIT">Debits</option>
          </select>

          <select value={status} onChange={(e) => setStatus(e.target.value)} className="os-input text-xs w-36">
            <option value="ALL">All Statuses</option>
            <option value="COMPLETED">Completed</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>

        <button
          onClick={handleDownloadCSV}
          disabled={!transactions.length}
          className="os-btn-secondary text-xs"
        >
          <Download className="h-3.5 w-3.5" />
          Download CSV
        </button>
      </div>

      {loading ? (
        <LoadingState rows={3} label="Loading immutable ledger..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadTransactions} />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No matching transactions"
          description="Demo wallet credits and simulated payment debits appear here as immutable MongoDB ledger entries."
        />
      ) : (
        <TransactionTable transactions={transactions} onSelect={setSelectedTx} />
      )}

      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172033]/35 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E8EDF4] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#172033]">Transaction Details</h3>
              <button onClick={() => setSelectedTx(null)} className="text-[#94A3B8] hover:text-[#172033]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Transaction ID</span>
                <span className="font-mono font-semibold text-[#172033]">{selectedTx.transactionId}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Type & Status</span>
                <span className="font-semibold text-[#172033]">
                  {selectedTx.type} • {selectedTx.status}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Amount</span>
                <span className="font-semibold text-[#172033]">{formatINR(selectedTx.amount)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Balance After</span>
                <span className="font-semibold text-[#172033]">{formatINR(selectedTx.balanceAfter)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Reference ID</span>
                <span className="font-mono text-[#172033]">{selectedTx.referenceId || '—'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#F1F5F9]">
                <span className="text-[#64748B]">Idempotency Key</span>
                <span className="font-mono text-[10px] text-[#64748B] truncate max-w-[200px]">
                  {selectedTx.idempotencyKey}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[#64748B]">Timestamp</span>
                <span className="text-[#172033]">{formatDateTime(selectedTx.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
