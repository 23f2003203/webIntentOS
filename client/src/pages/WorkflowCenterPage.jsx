import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { GitBranch, RotateCcw, XCircle, ExternalLink } from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { useToast } from '../context/ToastContext';
import WorkflowTimeline from '../components/WorkflowTimeline';
import AgentStatusBadge from '../components/AgentStatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { formatDateTime } from '../utils/formatters';

const FILTERS = ['All', 'Running', 'Awaiting Approval', 'Paused', 'Completed', 'Failed', 'Cancelled'];

export default function WorkflowCenterPage() {
  const [workflows, setWorkflows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const navigate = useNavigate();
  const { addToast } = useToast();

  const loadWorkflows = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/workflows', {
        params: statusFilter !== 'All' ? { status: statusFilter } : {},
      });
      const list = res.data.data.workflows || [];
      setWorkflows(list);
      setSelected((prev) => list.find((w) => w._id === prev?._id) || list[0] || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load workflows');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadWorkflows();
  }, [loadWorkflows]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onUpdate = (wf) => {
      setWorkflows((prev) => prev.map((w) => (w._id === wf._id ? wf : w)));
      setSelected((prev) => (prev?._id === wf._id ? wf : prev));
    };
    socket.on('workflow:update', onUpdate);
    return () => socket.off('workflow:update', onUpdate);
  }, []);

  const handleResume = async (id) => {
    setBusy(true);
    try {
      const res = await api.post(`/workflows/${id}/resume`, {});
      setSelected(res.data.data.workflow);
      await loadWorkflows();
      addToast({ title: 'Workflow Resumed', message: 'Checkpoints restored safely', type: 'success' });
    } catch (err) {
      addToast({ title: 'Resume Error', message: err.response?.data?.message || 'Could not resume', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async (id) => {
    setBusy(true);
    try {
      const res = await api.post(`/workflows/${id}/cancel`);
      setSelected(res.data.data.workflow);
      await loadWorkflows();
      addToast({ title: 'Workflow Cancelled', message: 'Pending approvals invalidated', type: 'info' });
    } catch (err) {
      addToast({ title: 'Cancel Error', message: err.response?.data?.message || 'Could not cancel', type: 'error' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState rows={4} label="Loading workflows..." />;
  if (error) return <ErrorState message={error} onRetry={loadWorkflows} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setStatusFilter(f)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
              statusFilter === f
                ? 'border-[#5B67F1] bg-[#5B67F1]/10 text-[#5B67F1]'
                : 'border-[#E8EDF4] bg-white text-[#64748B] hover:text-[#172033]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {workflows.length === 0 ? (
        <EmptyState
          icon={GitBranch}
          title="No workflows match this filter"
          description="Submit an intent in the Intent Console to watch LangGraph orchestration in real time."
          action={
            <button onClick={() => navigate('/intent-console')} className="os-btn-primary text-xs">
              Open Intent Console
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-2.5">
            {workflows.map((wf) => (
              <div
                key={wf._id}
                onClick={() => setSelected(wf)}
                className={`os-card p-4 cursor-pointer transition-all ${
                  selected?._id === wf._id ? 'border-[#5B67F1] ring-2 ring-[#5B67F1]/15' : 'hover:border-[#D5DFEE]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-semibold text-[#172033] line-clamp-1">{wf.name}</h4>
                  <AgentStatusBadge status={wf.status} />
                </div>
                <p className="text-[11px] text-[#64748B] mt-1 line-clamp-2">{wf.originalIntent}</p>
                <div className="mt-2.5 flex items-center justify-between text-[10px] text-[#94A3B8]">
                  <span>{(wf.selectedAgents || []).join(', ') || 'Supervisor'}</span>
                  <span>{formatDateTime(wf.startedAt || wf.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 space-y-4">
            {selected && (
              <>
                <div className="os-card p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="micro-label">Workflow v{selected.version}</p>
                    <h3 className="text-sm font-semibold text-[#172033] mt-0.5">{selected.name}</h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Current step: <strong>{selected.currentStep}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => navigate(`/intent-console?workflowId=${selected._id}`)}
                      className="os-btn-secondary text-xs py-1.5 px-3"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open in Console
                    </button>
                    {['Paused', 'Failed', 'Awaiting Approval'].includes(selected.status) && (
                      <button
                        onClick={() => handleResume(selected._id)}
                        disabled={busy}
                        className="os-btn-primary text-xs py-1.5 px-3"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Safe Resume
                      </button>
                    )}
                    {!['Completed', 'Cancelled'].includes(selected.status) && (
                      <button
                        onClick={() => handleCancel(selected._id)}
                        disabled={busy}
                        className="inline-flex items-center gap-1 rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                </div>

                <WorkflowTimeline workflow={selected} />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
