import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Wallet } from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ApprovalCard from '../components/ApprovalCard';
import ApprovalModal from '../components/ApprovalModal';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { formatINR } from '../utils/formatters';

const STATUS_TABS = ['Pending', 'Executed', 'Rejected', 'Expired', 'Failed', 'All'];

export default function ApprovalCenterPage() {
  const [approvals, setApprovals] = useState([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [statusTab, setStatusTab] = useState('Pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editingApproval, setEditingApproval] = useState(null);

  const { refreshWallet, fetchCounts } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const loadApprovals = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/approvals', {
        params: statusTab !== 'All' ? { status: statusTab } : {},
      });
      setApprovals(res.data.data.approvals || []);
      setWalletBalance(res.data.data.walletBalance ?? 0);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load approvals');
    } finally {
      setLoading(false);
    }
  }, [statusTab]);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onUpdate = () => loadApprovals();
    socket.on('approval:update', onUpdate);
    return () => socket.off('approval:update', onUpdate);
  }, [loadApprovals]);

  const handleApprove = async (approval) => {
    setBusy(true);
    try {
      await api.post(`/approvals/${approval._id}/approve`);
      await Promise.all([loadApprovals(), refreshWallet(), fetchCounts()]);
      addToast({
        title: 'Approved & Verified',
        message: `${approval.title} executed successfully.`,
        type: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Approval Execution Failed',
        message: err.response?.data?.message || 'Could not execute approval',
        type: 'error',
      });
      await loadApprovals();
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (approval, reason) => {
    setBusy(true);
    try {
      await api.post(`/approvals/${approval._id}/reject`, { reason });
      await Promise.all([loadApprovals(), fetchCounts()]);
      addToast({ title: 'Approval Rejected', message: approval.title, type: 'info' });
    } catch (err) {
      addToast({ title: 'Reject Failed', message: err.response?.data?.message || 'Failed', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveModify = async (approvalId, payload) => {
    setBusy(true);
    try {
      await api.post(`/approvals/${approvalId}/modify`, payload);
      setEditingApproval(null);
      await loadApprovals();
      addToast({ title: 'Approval Modified', message: 'Parameters updated & re-bound', type: 'success' });
    } catch (err) {
      addToast({ title: 'Modify Failed', message: err.response?.data?.message || 'Failed', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState rows={3} label="Loading approval queue..." />;
  if (error) return <ErrorState message={error} onRetry={loadApprovals} />;

  return (
    <div className="space-y-5">
      <div className="os-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_TABS.map((t) => (
            <button
              key={t}
              onClick={() => setStatusTab(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                statusTab === t
                  ? 'border-[#5B67F1] bg-[#5B67F1]/10 text-[#5B67F1]'
                  : 'border-[#E8EDF4] bg-white text-[#64748B] hover:text-[#172033]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <button
          onClick={() => navigate('/wallet')}
          className="inline-flex items-center gap-2 rounded-full bg-[#F8FAFC] border border-[#E8EDF4] px-3.5 py-1.5 text-xs font-medium text-[#172033] hover:border-[#5B67F1]/40"
        >
          <Wallet className="h-3.5 w-3.5 text-[#5B67F1]" />
          Available Demo Wallet: <strong>{formatINR(walletBalance)}</strong>
        </button>
      </div>

      {approvals.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title={`No ${statusTab.toLowerCase()} approvals`}
          description="AI agents never execute consequential actions without your explicit approval. Submit an intent or initiate a booking to see permission requests here."
        />
      ) : (
        <div className="space-y-4">
          {approvals.map((app) => (
            <ApprovalCard
              key={app._id}
              approval={app}
              walletBalance={walletBalance}
              onApprove={handleApprove}
              onReject={handleReject}
              onModify={(a) => setEditingApproval(a)}
              busy={busy}
            />
          ))}
        </div>
      )}

      <ApprovalModal
        approval={editingApproval}
        open={Boolean(editingApproval)}
        onClose={() => setEditingApproval(null)}
        onSave={handleSaveModify}
        busy={busy}
      />
    </div>
  );
}
