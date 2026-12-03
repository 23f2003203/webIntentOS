import React, { useState, useEffect } from 'react';
import { Save, Shield, Cpu, Wallet, Link2, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function SettingsPage() {
  const { user, setUser, wallet } = useAuth();
  const { addToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [aiProvider, setAiProvider] = useState(user?.settings?.aiProvider || 'groq');
  const [aiModel, setAiModel] = useState(user?.settings?.aiModel || 'openai/gpt-oss-120b');
  const [parallelExecution, setParallelExecution] = useState(
    user?.settings?.agentPreferences?.parallelExecution ?? true
  );
  const [expiryMinutes, setExpiryMinutes] = useState(
    user?.settings?.approvalPreferences?.expiryMinutes || 30
  );
  const [walletDemoLimit, setWalletDemoLimit] = useState(user?.settings?.walletDemoLimit || 200000);

  const [aiStatus, setAiStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/user/ai-status')
      .then((res) => setAiStatus(res.data.data))
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch('/user/profile', { name });
      setUser((prev) => ({ ...prev, name: res.data.data.user.name }));
      addToast({ title: 'Profile Updated', message: 'Your profile has been saved', type: 'success' });
    } catch (err) {
      addToast({ title: 'Save Failed', message: err.response?.data?.message || 'Error', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch('/user/settings', {
        aiProvider,
        aiModel,
        agentPreferences: { parallelExecution },
        approvalPreferences: { expiryMinutes: Number(expiryMinutes) },
        walletDemoLimit: Number(walletDemoLimit),
      });
      setUser((prev) => ({ ...prev, settings: res.data.data.settings }));
      const statusRes = await api.get('/user/ai-status');
      setAiStatus(statusRes.data.data);
      addToast({ title: 'Settings Saved', message: 'Preferences updated in MongoDB', type: 'success' });
    } catch (err) {
      addToast({ title: 'Save Failed', message: err.response?.data?.message || 'Error', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Profile */}
      <form onSubmit={handleSaveProfile} className="os-card p-6 space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-[#F1F5F9]">
          <div className="h-11 w-11 rounded-full bg-gradient-to-br from-[#5B67F1] to-[#8B5CF6] text-white font-semibold flex items-center justify-center">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[#172033]">Profile Information</h3>
            <p className="text-xs text-[#64748B]">{user?.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="micro-label block mb-1.5">Full Name</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="os-input" />
          </div>
          <div>
            <label className="micro-label block mb-1.5">Email Address</label>
            <input type="email" disabled value={user?.email || ''} className="os-input opacity-70 cursor-not-allowed" />
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="os-btn-primary text-xs">
            <Save className="h-3.5 w-3.5" />
            Save Profile
          </button>
        </div>
      </form>

      {/* AI Settings + Permissions + Wallet Limits */}
      <form onSubmit={handleSaveSettings} className="space-y-6">
        <div className="os-card p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#F1F5F9]">
            <Cpu className="h-4 w-4 text-[#5B67F1]" />
            <h3 className="text-sm font-semibold text-[#172033]">AI Provider & Agent Behavior</h3>
          </div>

          {aiStatus && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2 ${
                aiStatus.hasActiveKey
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                  : 'border-amber-200 bg-amber-50/70 text-amber-800'
              }`}
            >
              {aiStatus.hasActiveKey ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{aiStatus.notice} (API keys stay strictly on the backend server.)</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="micro-label block mb-1.5">Primary AI Provider</label>
              <select
                value={aiProvider}
                onChange={(e) => {
                  const p = e.target.value;
                  setAiProvider(p);
                  setAiModel(
                    p === 'openai'
                      ? 'gpt-4o-mini'
                      : p === 'groq'
                      ? 'openai/gpt-oss-120b'
                      : 'grok-3-mini'
                  );
                }}
                className="os-input"
              >
                <option value="groq">Groq (GPT-OSS 120B) — Primary</option>
                <option value="grok">Grok (xAI)</option>
                <option value="openai">OpenAI GPT — Adapter</option>
              </select>
            </div>
            <div>
              <label className="micro-label block mb-1.5">Model Identifier</label>
              <input type="text" value={aiModel} onChange={(e) => setAiModel(e.target.value)} className="os-input" />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#172033] cursor-pointer">
            <input
              type="checkbox"
              checked={parallelExecution}
              onChange={(e) => setParallelExecution(e.target.checked)}
              className="rounded border-[#CBD5E1] text-[#5B67F1]"
            />
            Allow Supervisor to run independent read-only agent searches in parallel
          </label>
        </div>

        {/* Permissions */}
        <div className="os-card p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#F1F5F9]">
            <Shield className="h-4 w-4 text-[#8B5CF6]" />
            <h3 className="text-sm font-semibold text-[#172033]">Permissions & Security Guardrails</h3>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] border border-[#E8EDF4] p-3.5 text-xs text-[#475569]">
            <strong>Mandatory Confirmation Enforced:</strong> Consequential actions (simulated payments, order placement, flight/hotel bookings) always require explicit user approval in the Approval Center and cannot be bypassed.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="micro-label block mb-1.5">Approval Request Expiry (Minutes)</label>
              <input
                type="number"
                min={5}
                max={1440}
                value={expiryMinutes}
                onChange={(e) => setExpiryMinutes(e.target.value)}
                className="os-input"
              />
            </div>

            <div>
              <label className="micro-label block mb-1.5">Demo Top-Up Limit (INR)</label>
              <input
                type="number"
                min={1000}
                max={1000000}
                value={walletDemoLimit}
                onChange={(e) => setWalletDemoLimit(e.target.value)}
                className="os-input"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="os-btn-primary text-xs">
              <Save className="h-3.5 w-3.5" />
              Save Preferences
            </button>
          </div>
        </div>
      </form>

      {/* Connected Services (Truthful status) */}
      <div className="os-card p-6 space-y-3">
        <div className="flex items-center gap-2 pb-3 border-b border-[#F1F5F9]">
          <Link2 className="h-4 w-4 text-[#5B67F1]" />
          <h3 className="text-sm font-semibold text-[#172033]">Connected Services & Adapters</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-[#E8EDF4] p-3.5 flex items-center justify-between">
            <div>
              <p className="font-semibold text-[#172033]">MongoDB Database & Ledger</p>
              <p className="text-[#64748B]">14 collections persisted locally</p>
            </div>
            <span className="rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 text-[10px] font-semibold">
              Connected
            </span>
          </div>

          <div className="rounded-xl border border-[#E8EDF4] p-3.5 flex items-center justify-between">
            <div>
              <p className="font-semibold text-[#172033]">Grok / OpenAI LLM API</p>
              <p className="text-[#64748B]">
                {aiStatus?.hasActiveKey ? 'API key configured on server' : 'No API key set (Deterministic Demo)'}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                aiStatus?.hasActiveKey ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
              }`}
            >
              {aiStatus?.hasActiveKey ? 'Live LLM' : 'Demo Mode'}
            </span>
          </div>

          <div className="rounded-xl border border-[#E8EDF4] p-3.5 flex items-center justify-between">
            <div>
              <p className="font-semibold text-[#172033]">Flight & Hotel GDS Providers</p>
              <p className="text-[#64748B]">Seeded Indian simulated inventory</p>
            </div>
            <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 text-[10px] font-semibold">
              Simulated Adapter
            </span>
          </div>

          <div className="rounded-xl border border-[#E8EDF4] p-3.5 flex items-center justify-between">
            <div>
              <p className="font-semibold text-[#172033]">Banking / Real Payment Gateway</p>
              <p className="text-[#64748B]">Sandbox Demo Wallet ({wallet?.currency || 'INR'})</p>
            </div>
            <span className="rounded-full bg-slate-100 text-slate-700 px-2.5 py-0.5 text-[10px] font-semibold">
              Not Connected (Simulated)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
