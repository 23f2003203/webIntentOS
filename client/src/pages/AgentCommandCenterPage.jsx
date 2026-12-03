import React, { useState, useEffect, useCallback } from 'react';
import { Play, Terminal, Wrench, Shield } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import AgentCard from '../components/AgentCard';
import AgentStatusBadge from '../components/AgentStatusBadge';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import { formatDateTime } from '../utils/formatters';

export default function AgentCommandCenterPage() {
  const [agents, setAgents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [executing, setExecuting] = useState(false);
  const [testOutput, setTestOutput] = useState(null);
  const { addToast } = useToast();

  const loadAgents = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/agents');
      const list = res.data.data.agents || [];
      setAgents(list);
      setSelected((prev) => list.find((a) => a.id === prev?.id) || list[0] || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load agents');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  const handleRunSafeCheck = async (agent) => {
    setExecuting(true);
    setTestOutput(null);
    try {
      const defaultParams =
        agent.id === 'shopping-agent'
          ? { productCategory: 'Smartphones', maxPrice: 30000 }
          : agent.id === 'flight-agent'
          ? { fromCity: 'Delhi', toCity: 'Goa', passengers: 2 }
          : agent.id === 'hotel-agent'
          ? { toCity: 'Goa', nights: 3, guests: 2 }
          : { amount: 4500 };

      const res = await api.post(`/agents/${agent.id}/execute`, {
        query: `Safe diagnostic read-only run for ${agent.name}`,
        params: defaultParams,
      });
      setTestOutput(res.data.data.output);
      await loadAgents();
      addToast({ title: `${agent.name} Executed`, message: 'Read-only check completed', type: 'success' });
    } catch (err) {
      addToast({
        title: 'Execution Failed',
        message: err.response?.data?.message || 'Error executing agent',
        type: 'error',
      });
    } finally {
      setExecuting(false);
    }
  };

  if (loading) return <LoadingState rows={4} label="Loading specialized agents..." />;
  if (error) return <ErrorState message={error} onRetry={loadAgents} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {agents.map((agent) => (
          <AgentCard
            key={agent.id}
            agent={agent}
            onAction={(a) => {
              setSelected(a);
              setTestOutput(null);
            }}
            actionLabel="Inspect"
          />
        ))}
      </div>

      {selected && (
        <div className="os-card p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#F1F5F9]">
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="text-base font-semibold text-[#172033]">{selected.name}</h3>
                <AgentStatusBadge status={selected.status} />
              </div>
              <p className="text-xs text-[#64748B] mt-1">{selected.description}</p>
            </div>
            <button
              onClick={() => handleRunSafeCheck(selected)}
              disabled={executing}
              className="os-btn-primary text-xs"
            >
              <Play className="h-3.5 w-3.5" />
              {executing ? 'Running...' : 'Run Safe Read-Only Diagnostic'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF4] p-4">
              <p className="micro-label flex items-center gap-1.5">
                <Wrench className="h-3.5 w-3.5 text-[#5B67F1]" />
                Permitted Tool Registry
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {selected.permittedTools.map((tool) => (
                  <span key={tool} className="rounded-lg bg-white border border-[#E8EDF4] px-2.5 py-1 font-mono text-[11px] text-[#172033]">
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF4] p-4">
              <p className="micro-label flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-amber-600" />
                Mandatory Approval Gates
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {selected.requiresApprovalFor.map((gate) => (
                  <span key={gate} className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                    {gate}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {testOutput && (
            <div className="rounded-xl bg-[#172033] text-slate-100 p-4 text-xs font-mono overflow-x-auto">
              <div className="flex items-center gap-2 text-slate-400 mb-2">
                <Terminal className="h-3.5 w-3.5" />
                <span>Structured Agent Output</span>
              </div>
              <pre className="whitespace-pre-wrap">{JSON.stringify(testOutput, null, 2)}</pre>
            </div>
          )}

          <div>
            <p className="micro-label mb-2.5">Recent Execution History</p>
            {selected.recentExecutions?.length === 0 ? (
              <p className="text-xs text-[#64748B]">No recorded executions for this agent yet.</p>
            ) : (
              <div className="divide-y divide-[#F1F5F9] border border-[#E8EDF4] rounded-xl overflow-hidden text-xs">
                {selected.recentExecutions.map((ex) => (
                  <div key={ex._id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-white">
                    <div>
                      <span className="font-semibold text-[#172033]">{ex.action}</span>
                      <span className="ml-2 text-[#64748B]">{ex.durationMs} ms</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[#94A3B8]">{formatDateTime(ex.createdAt)}</span>
                      <AgentStatusBadge status={ex.status === 'COMPLETED' ? 'Completed' : ex.status === 'FAILED' ? 'Failed' : 'Working'} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
