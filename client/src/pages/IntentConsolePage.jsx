import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Wallet,
  RefreshCw,
} from 'lucide-react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import IntentInput from '../components/IntentInput';
import WorkflowTimeline from '../components/WorkflowTimeline';
import ProductComparison from '../components/ProductComparison';
import ProductCard from '../components/ProductCard';
import FlightCard from '../components/FlightCard';
import HotelCard from '../components/HotelCard';
import BookingSummary from '../components/BookingSummary';
import ApprovalCard from '../components/ApprovalCard';
import TransactionTable from '../components/TransactionTable';
import EmptyState from '../components/EmptyState';
import { formatINR } from '../utils/formatters';

export default function IntentConsolePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { wallet, refreshWallet, fetchCounts } = useAuth();
  const { addToast } = useToast();

  const [workflow, setWorkflow] = useState(null);
  const [approvals, setApprovals] = useState([]);
  const [recentWorkflows, setRecentWorkflows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  // Clarification fields
  const [clarFrom, setClarFrom] = useState('');
  const [clarTo, setClarTo] = useState('');
  const [clarDate, setClarDate] = useState('2026-12-15');
  const [clarPassengers, setClarPassengers] = useState(2);

  const activeId = searchParams.get('workflowId');

  const loadWorkflowDetail = useCallback(async (id) => {
    if (!id) return;
    try {
      const res = await api.get(`/workflows/${id}`);
      setWorkflow(res.data.data.workflow);
      setApprovals(res.data.data.approvals || []);
    } catch {
      // ignore if invalid id
    }
  }, []);

  const loadRecent = useCallback(async () => {
    try {
      const res = await api.get('/workflows');
      const list = res.data.data.workflows || [];
      setRecentWorkflows(list.slice(0, 8));
      if (!activeId && list[0]) {
        setSearchParams({ workflowId: list[0]._id }, { replace: true });
      }
    } catch {
      // ignore
    }
  }, [activeId, setSearchParams]);

  useEffect(() => {
    loadRecent();
  }, [loadRecent]);

  useEffect(() => {
    if (activeId) loadWorkflowDetail(activeId);
  }, [activeId, loadWorkflowDetail]);

  // Listen to live workflow and approval Socket.IO updates
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onWfUpdate = (wf) => {
      if (wf._id === activeId) {
        setWorkflow(wf);
      }
      setRecentWorkflows((prev) => {
        const exists = prev.some((p) => p._id === wf._id);
        return exists ? prev.map((p) => (p._id === wf._id ? wf : p)) : [wf, ...prev].slice(0, 8);
      });
    };

    const onAppUpdate = () => {
      if (activeId) loadWorkflowDetail(activeId);
    };

    socket.on('workflow:update', onWfUpdate);
    socket.on('approval:update', onAppUpdate);
    return () => {
      socket.off('workflow:update', onWfUpdate);
      socket.off('approval:update', onAppUpdate);
    };
  }, [activeId, loadWorkflowDetail]);

  const handleSubmitIntent = async (text) => {
    setLoading(true);
    try {
      const res = await api.post('/intents', { intent: text });
      const wf = res.data.data.workflow;
      setWorkflow(wf);
      setApprovals([]);
      setSearchParams({ workflowId: wf._id });
      await loadRecent();
      await fetchCounts();
      addToast({ title: 'Intent Processed', message: `Category: ${wf.category}`, type: 'success' });
    } catch (err) {
      addToast({
        title: 'Intent Failed',
        message: err.response?.data?.message || 'Error processing intent',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitClarification = async (e) => {
    e.preventDefault();
    if (!workflow) return;
    setActionBusy(true);
    try {
      const res = await api.post(`/workflows/${workflow._id}/resume`, {
        clarificationContext: {
          fromCity: clarFrom,
          toCity: clarTo,
          travelDate: clarDate,
          passengers: Number(clarPassengers),
          guests: Number(clarPassengers),
        },
      });
      setWorkflow(res.data.data.workflow);
      addToast({ title: 'Clarification Received', message: 'Agents resumed execution', type: 'success' });
    } catch (err) {
      addToast({
        title: 'Resume Failed',
        message: err.response?.data?.message || 'Could not resume workflow',
        type: 'error',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleRequestSelectionApproval = async (type, itemId, options = {}) => {
    if (!workflow) return;
    setActionBusy(true);
    try {
      await api.post(`/workflows/${workflow._id}/select`, { type, itemId, options });
      await loadWorkflowDetail(workflow._id);
      await fetchCounts();
      addToast({
        title: 'Approval Requested',
        message: 'Review and approve the action below or in Approval Center.',
        type: 'warning',
      });
    } catch (err) {
      addToast({
        title: 'Selection Failed',
        message: err.response?.data?.message || 'Could not create approval',
        type: 'error',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handlePreparePayment = async () => {
    if (!workflow) return;
    setActionBusy(true);
    try {
      await api.post(`/workflows/${workflow._id}/prepare-payment`);
      await loadWorkflowDetail(workflow._id);
      await fetchCounts();
      addToast({
        title: 'Payment Authorization Ready',
        message: 'Confirm payment in the Approval card below.',
        type: 'warning',
      });
    } catch (err) {
      addToast({
        title: 'Payment Prep Failed',
        message: err.response?.data?.message || 'Could not prepare payment',
        type: 'error',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleApproveInline = async (approval) => {
    setActionBusy(true);
    try {
      const res = await api.post(`/approvals/${approval._id}/approve`);
      setWorkflow(res.data.data.workflow);
      await loadWorkflowDetail(approval.workflowId?._id || approval.workflowId);
      await refreshWallet();
      await fetchCounts();
      addToast({
        title: 'Action Executed & Verified',
        message: approval.title,
        type: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Execution Blocked',
        message: err.response?.data?.message || 'Could not execute approval',
        type: 'error',
      });
      await loadWorkflowDetail(workflow._id);
    } finally {
      setActionBusy(false);
    }
  };

  const handleRejectInline = async (approval, reason) => {
    setActionBusy(true);
    try {
      await api.post(`/approvals/${approval._id}/reject`, { reason });
      await loadWorkflowDetail(workflow._id);
      await fetchCounts();
      addToast({ title: 'Approval Rejected', message: approval.title, type: 'info' });
    } catch (err) {
      addToast({
        title: 'Reject Failed',
        message: err.response?.data?.message || 'Error rejecting approval',
        type: 'error',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const shoppingResult = workflow?.agentResults?.['Shopping Agent']?.result;
  const flightResult = workflow?.agentResults?.['Flight Agent']?.result;
  const hotelResult = workflow?.agentResults?.['Hotel Agent']?.result;
  const paymentResult = workflow?.agentResults?.['Payment Agent']?.result;
  const pendingApprovals = approvals.filter((a) => a.status === 'Pending');

  return (
    <div className="space-y-6">
      <IntentInput onSubmit={handleSubmitIntent} loading={loading} />

      {/* Quick switcher for recent intents */}
      {recentWorkflows.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="micro-label shrink-0">Recent Sessions:</span>
          {recentWorkflows.map((wf) => (
            <button
              key={wf._id}
              onClick={() => setSearchParams({ workflowId: wf._id })}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs transition-all ${
                wf._id === workflow?._id
                  ? 'border-[#5B67F1] bg-[#5B67F1]/10 text-[#5B67F1] font-medium'
                  : 'border-[#E8EDF4] bg-white text-[#64748B] hover:text-[#172033]'
              }`}
            >
              {wf.name.slice(0, 34)}
            </button>
          ))}
        </div>
      )}

      {!workflow ? (
        <EmptyState
          icon={Sparkles}
          title="Submit your first natural-language intent"
          description="WebIntentOS parses your goal, spawns specialized agents in parallel, requests approval before consequential actions, and verifies every database update."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 columns: Interactive Results, Approvals, Clarification */}
          <div className="lg:col-span-8 space-y-5">
            {/* Parsed Intent Summary */}
            <div className="os-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#5B67F1]/10 text-[#5B67F1] px-2.5 py-0.5 text-[11px] font-semibold">
                      {workflow.category}
                    </span>
                    <span className="rounded-full bg-[#F1F5F9] text-[#475569] px-2.5 py-0.5 text-[11px] font-medium">
                      {workflow.aiProviderInfo?.mode === 'live_llm'
                        ? `${workflow.aiProviderInfo.provider.toUpperCase()} (${workflow.aiProviderInfo.model})`
                        : 'Deterministic Demo Mode'}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-semibold text-[#172033]">
                    “{workflow.originalIntent}”
                  </h3>
                </div>
                <button
                  onClick={() => loadWorkflowDetail(workflow._id)}
                  className="os-btn-secondary text-xs py-1.5 px-3"
                >
                  <RefreshCw className="h-3 w-3" />
                  Refresh
                </button>
              </div>

              {workflow.parsedIntent?.constraints?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {workflow.parsedIntent.constraints.map((c, idx) => (
                    <span
                      key={idx}
                      className="rounded-md bg-[#F8FAFC] border border-[#E8EDF4] px-2.5 py-1 text-[11px] text-[#475569]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Supervisor AI Recommendation */}
            {workflow.agentResults?._aiRecommendation && (
              <div className="os-card p-5 border-[#5B67F1]/25 bg-gradient-to-br from-white to-[#F7F8FF]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="micro-label text-[#5B67F1] flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    AI Supervisor Recommendation
                  </span>
                  <span className="text-[11px] text-[#64748B]">
                    {workflow.agentResults._aiRecommendation.generatedBy}
                  </span>
                </div>
                <h4 className="mt-1.5 text-sm font-semibold text-[#172033]">
                  {workflow.agentResults._aiRecommendation.headline}
                </h4>
                <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                  {workflow.agentResults._aiRecommendation.recommendation}
                </p>
                {workflow.agentResults._aiRecommendation.highlights?.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {workflow.agentResults._aiRecommendation.highlights.map((hl, i) => (
                      <span
                        key={i}
                        className="rounded-full bg-white border border-[#E8EDF4] px-2.5 py-0.5 text-[11px] text-[#172033]"
                      >
                        {hl}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Missing Information / Clarification Box */}
            {workflow.status === 'Paused' && workflow.clarificationQuestion && (
              <div className="os-card p-5 border-amber-200 bg-amber-50/40">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <h4 className="text-sm font-semibold text-[#172033]">Clarification Needed</h4>
                    <p className="text-xs text-[#475569] mt-0.5">{workflow.clarificationQuestion}</p>

                    <form onSubmit={handleSubmitClarification} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        placeholder="Departure city (e.g. Delhi)"
                        value={clarFrom}
                        onChange={(e) => setClarFrom(e.target.value)}
                        className="os-input bg-white"
                      />
                      <input
                        type="text"
                        required
                        placeholder="Destination city (e.g. Goa)"
                        value={clarTo}
                        onChange={(e) => setClarTo(e.target.value)}
                        className="os-input bg-white"
                      />
                      <input
                        type="date"
                        value={clarDate}
                        onChange={(e) => setClarDate(e.target.value)}
                        className="os-input bg-white"
                      />
                      <input
                        type="number"
                        min={1}
                        max={9}
                        value={clarPassengers}
                        onChange={(e) => setClarPassengers(e.target.value)}
                        placeholder="Passengers"
                        className="os-input bg-white"
                      />
                      <div className="sm:col-span-2 flex justify-end">
                        <button type="submit" disabled={actionBusy} className="os-btn-primary text-xs">
                          {actionBusy ? 'Resuming...' : 'Provide Details & Resume'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* Pending Approvals Inline */}
            {pendingApprovals.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-[#172033] flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-amber-600" />
                    Pending Permission Requests ({pendingApprovals.length})
                  </h4>
                  <button
                    onClick={() => navigate('/wallet')}
                    className="text-xs font-medium text-[#5B67F1] hover:underline flex items-center gap-1"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    Top Up Demo Wallet
                  </button>
                </div>
                {pendingApprovals.map((app) => (
                  <ApprovalCard
                    key={app._id}
                    approval={app}
                    walletBalance={wallet?.balance}
                    onApprove={handleApproveInline}
                    onReject={handleRejectInline}
                    busy={actionBusy}
                  />
                ))}
              </div>
            )}

            {/* Trip / Booking Summary */}
            <BookingSummary
              workflow={workflow}
              walletBalance={wallet?.balance || 0}
              onPreparePayment={handlePreparePayment}
              busy={actionBusy}
            />

            {/* Final Result Verification Card for Cart */}
            {workflow.finalResult?.type === 'CART_UPDATED' && (
              <div className="os-card p-5 border-emerald-200 bg-emerald-50/50 flex items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-semibold text-emerald-950">Cart Update Verified</h4>
                    <p className="text-xs text-emerald-800 mt-0.5">{workflow.finalResult.summary}</p>
                  </div>
                </div>
                <button onClick={() => navigate('/shopping')} className="os-btn-primary text-xs shrink-0">
                  Open Cart & Checkout
                </button>
              </div>
            )}

            {/* Shopping Results */}
            {shoppingResult?.products?.length > 0 && (
              <div className="space-y-4">
                {shoppingResult.comparison?.length > 1 && (
                  <ProductComparison
                    products={shoppingResult.comparison}
                    onSelectAction={(p) =>
                      handleRequestSelectionApproval('ADD_TO_CART', p._id, { quantity: 1 })
                    }
                  />
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {shoppingResult.products.map((p) => (
                    <ProductCard
                      key={p._id}
                      product={p}
                      actionLabel="Request Cart Approval"
                      onAddToCart={(prod) =>
                        handleRequestSelectionApproval('ADD_TO_CART', prod._id, { quantity: 1 })
                      }
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Flight Results */}
            {flightResult?.flights?.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-[#172033]">
                  Flight Agent Results ({flightResult.flights.length} simulated options)
                </h4>
                {flightResult.flights.map((f) => (
                  <FlightCard
                    key={f._id}
                    flight={f}
                    passengers={f.passengers || 2}
                    selected={workflow.selections?.flight?.flightId === f._id}
                    actionLabel="Select & Request Approval"
                    onSelect={(fl) =>
                      handleRequestSelectionApproval('SELECT_FLIGHT', fl._id, {
                        passengers: fl.passengers || 2,
                        travelDate: fl.travelDate || 'Next Available',
                      })
                    }
                  />
                ))}
              </div>
            )}

            {/* Hotel Results */}
            {hotelResult?.hotels?.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold text-[#172033]">
                  Hotel Agent Results ({hotelResult.hotels.length} simulated options)
                </h4>
                {hotelResult.hotels.map((h) => (
                  <HotelCard
                    key={h._id}
                    hotel={h}
                    nights={h.nights || 3}
                    selected={workflow.selections?.hotel?.hotelId === h._id}
                    actionLabel="Select & Request Approval"
                    onSelect={(ht) =>
                      handleRequestSelectionApproval('SELECT_HOTEL', ht._id, {
                        nights: ht.nights || 3,
                        guests: ht.guests || 2,
                      })
                    }
                  />
                ))}
              </div>
            )}

            {/* Transaction Check Results */}
            {paymentResult?.recentTransactions && (
              <div className="space-y-3">
                <div className="os-card p-4 flex items-center justify-between">
                  <div>
                    <p className="micro-label">Payment Agent Ledger Check</p>
                    <p className="text-lg font-semibold text-[#172033] mt-0.5">
                      Available Demo Balance: {formatINR(paymentResult.walletBalance)}
                    </p>
                  </div>
                  <button onClick={() => navigate('/transactions')} className="os-btn-secondary text-xs">
                    Full History
                  </button>
                </div>
                <TransactionTable transactions={paymentResult.recentTransactions} />
              </div>
            )}
          </div>

          {/* Right 4 columns: Live Workflow Timeline */}
          <div className="lg:col-span-4 space-y-4">
            <WorkflowTimeline workflow={workflow} />
          </div>
        </div>
      )}
    </div>
  );
}
