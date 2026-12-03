import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, History, ExternalLink } from 'lucide-react';
import api from '../services/api';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { formatDateTime } from '../utils/formatters';

const AGENTS = ['ALL', 'Supervisor', 'Shopping Agent', 'Flight Agent', 'Hotel Agent', 'Payment Agent', 'Wallet Service', 'Auth Service'];
const STATUSES = ['ALL', 'SUCCESS', 'PENDING', 'FAILED', 'INFO'];

export default function ActivityHistoryPage() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [agent, setAgent] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadLogs = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/user/audit-logs', {
        params: {
          search: search || undefined,
          agent: agent !== 'ALL' ? agent : undefined,
          status: status !== 'ALL' ? status : undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        },
      });
      setLogs(res.data.data.logs || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [search, agent, status, fromDate, toDate]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-5">
      <div className="os-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-[#94A3B8] absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search action or detail..."
            className="os-input pl-8 text-xs"
          />
        </div>

        <select value={agent} onChange={(e) => setAgent(e.target.value)} className="os-input text-xs">
          {AGENTS.map((a) => (
            <option key={a} value={a}>{a === 'ALL' ? 'All Agents' : a}</option>
          ))}
        </select>

        <select value={status} onChange={(e) => setStatus(e.target.value)} className="os-input text-xs">
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s === 'ALL' ? 'All Statuses' : s}</option>
          ))}
        </select>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="os-input text-xs"
          title="From Date"
        />
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="os-input text-xs"
          title="To Date"
        />
      </div>

      {loading ? (
        <LoadingState rows={3} label="Loading append-only audit trail..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadLogs} />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No audit activity matched"
          description="Every intent, agent execution, approval decision, and payment verification is permanently recorded here."
        />
      ) : (
        <div className="os-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E8EDF4] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Agent</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Workflow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 text-[#64748B] whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#172033]">{log.agent}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-[#475569]">{log.action}</td>
                    <td className="py-3 px-4 text-[#172033] max-w-md">{log.description}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          log.status === 'SUCCESS'
                            ? 'bg-emerald-50 text-emerald-700'
                            : log.status === 'FAILED'
                            ? 'bg-red-50 text-red-700'
                            : log.status === 'PENDING'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {log.workflowId?._id ? (
                        <button
                          onClick={() => navigate(`/intent-console?workflowId=${log.workflowId._id}`)}
                          className="inline-flex items-center gap-1 text-[#5B67F1] hover:underline font-medium"
                        >
                          View
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      ) : (
                        <span className="text-[#94A3B8]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
