import React, { useState, useEffect, useCallback } from 'react';
import { Plus, AlertTriangle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import WalletBalanceCard from '../components/WalletBalanceCard';
import TransactionTable from '../components/TransactionTable';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import { formatINR } from '../utils/formatters';

const PRESETS = [2000, 5000, 10000, 25000];

export default function WalletPage() {
  const [summary, setSummary] = useState(null);
  const [amount, setAmount] = useState('10000');
  const [description, setDescription] = useState('Hackathon Demo Top-Up');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const { setWallet } = useAuth();
  const { addToast } = useToast();

  const loadWallet = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/wallet');
      setSummary(res.data.data);
      setWallet(res.data.data.wallet);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load Demo Wallet');
    } finally {
      setLoading(false);
    }
  }, [setWallet]);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  const handleTopup = async (e) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      addToast({ title: 'Invalid Amount', message: 'Enter a positive INR amount', type: 'warning' });
      return;
    }

    setBusy(true);
    try {
      const res = await api.post('/wallet/topup', {
        amount: numeric,
        description: description.trim() || 'Demo Wallet Top-Up',
      });
      await loadWallet();
      addToast({
        title: 'Demo Money Added',
        message: `Credited ${formatINR(numeric)} (New balance: ${formatINR(res.data.data.wallet.balance)})`,
        type: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Top-Up Failed',
        message: err.response?.data?.message || 'Could not credit wallet',
        type: 'error',
      });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState rows={3} label="Loading Demo Wallet..." />;
  if (error) return <ErrorState message={error} onRetry={loadWallet} />;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 flex items-center gap-2.5">
        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
        <span>
          <strong>Demo Sandbox Notice:</strong> WebIntentOS Wallet uses simulated INR demo funds stored in an immutable MongoDB ledger. It does not process real money or real banking transactions.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <WalletBalanceCard
            wallet={summary?.wallet}
            transactionCount={summary?.transactionCount || 0}
          />
        </div>

        <div className="lg:col-span-5 os-card p-6">
          <p className="micro-label">Add Simulated Money</p>
          <h3 className="text-base font-semibold text-[#172033] mt-1">Demo Top-Up</h3>

          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAmount(String(p))}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  Number(amount) === p
                    ? 'border-[#5B67F1] bg-[#5B67F1]/10 text-[#5B67F1]'
                    : 'border-[#E8EDF4] bg-[#F8FAFC] text-[#475569] hover:border-[#CBD5E1]'
                }`}
              >
                +{formatINR(p)}
              </button>
            ))}
          </div>

          <form onSubmit={handleTopup} className="mt-4 space-y-3">
            <div>
              <label className="micro-label block mb-1">Amount (INR)</label>
              <input
                type="number"
                min={1}
                max={500000}
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="os-input"
              />
            </div>
            <div>
              <label className="micro-label block mb-1">Note</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="os-input"
              />
            </div>
            <button type="submit" disabled={busy} className="os-btn-primary w-full text-xs">
              <Plus className="h-3.5 w-3.5" />
              {busy ? 'Crediting Ledger...' : `Add ${formatINR(Number(amount) || 0)} (Simulated)`}
            </button>
          </form>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-[#172033] mb-3">Recent Wallet Activity</h3>
        <TransactionTable transactions={summary?.recentTransactions || []} />
      </div>
    </div>
  );
}
