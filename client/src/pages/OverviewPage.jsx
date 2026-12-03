import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  GitBranch,
  ShieldAlert,
  Wallet,
  Receipt,
  Layers,
  ArrowRight,
  Plane,
  ShoppingBag,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import IntentInput from '../components/IntentInput';
import DashboardCard from '../components/DashboardCard';
import AgentCard from '../components/AgentCard';
import AgentStatusBadge from '../components/AgentStatusBadge';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import { formatINR, formatTimeAgo, getGreeting } from '../utils/formatters';

export default function OverviewPage() {
  const { user, fetchCounts } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submittingIntent, setSubmittingIntent] = useState(false);

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/user/dashboard');
      setData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleIntentSubmit = async (intentText) => {
    setSubmittingIntent(true);
    try {
      const res = await api.post('/intents', { intent: intentText });
      const wf = res.data.data.workflow;
      await fetchCounts();
      addToast({
        title: 'Intent Dispatched',
        message: `Supervisor initialized "${wf.name}"`,
        type: 'success',
      });
      navigate(`/intent-console?workflowId=${wf._id}`);
    } catch (err) {
      addToast({
        title: 'Intent Error',
        message: err.response?.data?.message || 'Could not process intent',
        type: 'error',
      });
    } finally {
      setSubmittingIntent(false);
    }
  };

  if (loading) return <LoadingState rows={6} label="Loading WebIntentOS telemetry..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const stats = data?.stats || {};
  const agents = data?.agentRoster || [];
  const recent = data?.recentActivity || {};

  // Build simple spend/activity chart data from recent payments
  const chartData = [...(recent.payments || [])]
    .reverse()
    .map((tx, idx) => ({
      name: tx.transactionId?.slice(-4) || `#${idx + 1}`,
      amount: tx.amount,
      balanceAfter: tx.balanceAfter,
    }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="micro-label">{data?.aiStatus?.notice || 'WebIntentOS Active'}</p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-[#172033]">
            {getGreeting()}, {user?.name?.split(' ')[0] || 'there'}
          </h2>
          <p className="text-sm text-[#64748B] mt-0.5">What would you like to accomplish today?</p>
        </div>
        <button
          onClick={() => navigate('/intent-console')}
          className="os-btn-secondary text-xs"
        >
          Open Full Intent Console
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Main Intent Input */}
      <IntentInput onSubmit={handleIntentSubmit} loading={submittingIntent} />

      {/* 6 Dynamic MongoDB Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <DashboardCard label="Total Tasks" value={stats.totalTasks || 0} icon={Layers} accent="indigo" />
        <DashboardCard label="Completed Tasks" value={stats.completedTasks || 0} icon={CheckCircle2} accent="emerald" />
        <DashboardCard label="Active Workflows" value={stats.activeWorkflows || 0} icon={GitBranch} accent="violet" />
        <DashboardCard label="Pending Approvals" value={stats.pendingApprovals || 0} icon={ShieldAlert} accent="amber" />
        <DashboardCard
          label="Wallet Balance"
          value={formatINR(stats.walletBalance || 0)}
          hint="Demo Sandbox"
          icon={Wallet}
          accent="slate"
        />
        <DashboardCard label="Transactions" value={stats.totalTransactions || 0} icon={Receipt} accent="indigo" />
      </div>

      {/* Active Agents */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="micro-label">Autonomous Fleet</p>
            <h3 className="text-base font-semibold text-[#172033]">Active Specialized Agents</h3>
          </div>
          <button onClick={() => navigate('/agents')} className="text-xs font-medium text-[#5B67F1] hover:underline">
            Command Center →
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {agents.map((agent) => (
            <AgentCard
              key={agent.id}
              agent={agent}
              onAction={() => navigate('/agents')}
              actionLabel="Manage"
            />
          ))}
        </div>
      </div>

      {/* Recent Activity & Ledger Balance Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 os-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="micro-label">Live Activity</p>
              <h3 className="text-sm font-semibold text-[#172033]">Recent Workflows & Approvals</h3>
            </div>
            <button onClick={() => navigate('/workflows')} className="text-xs font-medium text-[#5B67F1] hover:underline">
              All Workflows →
            </button>
          </div>

          <div className="space-y-2.5">
            {(recent.workflows || []).length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">
                No workflows yet. Submit an intent above to launch your first agent task!
              </p>
            ) : (
              recent.workflows.map((wf) => (
                <div
                  key={wf._id}
                  onClick={() => navigate(`/intent-console?workflowId=${wf._id}`)}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E8EDF4] bg-[#F8FAFC]/70 px-3.5 py-2.5 cursor-pointer hover:border-[#5B67F1]/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#172033] truncate">{wf.name}</p>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      {(wf.selectedAgents || []).join(', ') || 'Supervisor'} • {formatTimeAgo(wf.createdAt)}
                    </p>
                  </div>
                  <AgentStatusBadge status={wf.status} />
                </div>
              ))
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-[#F1F5F9] grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-[#F8FAFC] p-3 border border-[#E8EDF4]">
              <p className="font-semibold text-[#172033] flex items-center gap-1.5">
                <Plane className="h-3.5 w-3.5 text-sky-600" />
                Recent Bookings ({recent.bookings?.length || 0})
              </p>
              {recent.bookings?.[0] ? (
                <p className="text-[#64748B] mt-1 truncate">
                  {recent.bookings[0].bookingRef} • {recent.bookings[0].type} ({recent.bookings[0].status})
                </p>
              ) : (
                <p className="text-[#94A3B8] mt-1">No simulated bookings yet</p>
              )}
            </div>

            <div className="rounded-xl bg-[#F8FAFC] p-3 border border-[#E8EDF4]">
              <p className="font-semibold text-[#172033] flex items-center gap-1.5">
                <ShoppingBag className="h-3.5 w-3.5 text-[#5B67F1]" />
                Recent Orders ({recent.orders?.length || 0})
              </p>
              {recent.orders?.[0] ? (
                <p className="text-[#64748B] mt-1 truncate">
                  {recent.orders[0].orderNumber} • {formatINR(recent.orders[0].totalAmount)}
                </p>
              ) : (
                <p className="text-[#94A3B8] mt-1">No orders placed yet</p>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 os-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="micro-label">Wallet Telemetry</p>
                <h3 className="text-sm font-semibold text-[#172033]">Balance Trajectory (Demo)</h3>
              </div>
              <button onClick={() => navigate('/transactions')} className="text-xs font-medium text-[#5B67F1] hover:underline">
                Ledger →
              </button>
            </div>

            {chartData.length > 0 ? (
              <div className="h-44 w-full mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="balGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#5B67F1" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#5B67F1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} width={52} />
                    <Tooltip formatter={(v) => formatINR(v)} />
                    <Area type="monotone" dataKey="balanceAfter" stroke="#5B67F1" strokeWidth={2} fill="url(#balGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-44 flex items-center justify-center text-xs text-[#94A3B8]">
                No wallet ledger data yet
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#F1F5F9] space-y-2">
            <p className="micro-label">Recent Payments</p>
            {(recent.payments || []).slice(0, 3).map((tx) => (
              <div key={tx._id} className="flex items-center justify-between text-xs">
                <span className="text-[#475569] truncate max-w-[190px]">{tx.description}</span>
                <span className={`font-semibold ${tx.type === 'CREDIT' ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {tx.type === 'CREDIT' ? '+' : '-'}{formatINR(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
