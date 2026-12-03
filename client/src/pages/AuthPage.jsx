import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, ShieldCheck, Bot, Wallet } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function AuthPage() {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const { login, register, loginDemo } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (mode === 'forgot') {
      setForgotSent(true);
      addToast({
        title: 'Reset Request Recorded (Demo UI)',
        message: 'For hackathon testing, use the Demo Account or register a new account.',
        type: 'info',
      });
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email, password);
        addToast({ title: 'Welcome back', message: 'Signed in to WebIntentOS', type: 'success' });
      } else {
        await register(name, email, password);
        addToast({ title: 'Account created', message: 'Your WebIntentOS workspace is ready', type: 'success' });
      }
      navigate('/');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      await loginDemo();
      addToast({
        title: 'Demo Account Ready',
        message: 'Signed in as Aarav Sharma with ₹25,000 Demo Wallet balance',
        type: 'success',
      });
      navigate('/');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Demo login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top minimal header echoing reference aesthetic */}
      <header className="h-16 bg-white border-b border-[#E8EDF4] px-6 flex items-center justify-between">
        <BrandLogo />
        <div className="flex items-center gap-3 text-xs font-medium text-[#64748B]">
          <span className="hidden sm:inline tracking-[0.12em] uppercase">Your Intent. Your Agents. Your Control.</span>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left presentation */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="lg:col-span-6 space-y-6"
          >
            <p className="micro-label text-[#5B67F1]">AI Personal Action Operating System</p>
            <h1 className="text-3xl sm:text-4xl font-light tracking-[0.04em] text-[#172033] leading-tight">
              INTENT TO <span className="font-semibold">VERIFIED ACTION</span>
            </h1>
            <p className="text-sm text-[#64748B] leading-relaxed max-w-lg">
              Describe what you want in natural language. WebIntentOS plans the workflow, delegates to specialized agents, pauses for your approval before consequential actions, and verifies every state change.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="os-card p-4">
                <Bot className="h-4 w-4 text-[#5B67F1]" />
                <p className="mt-2 text-xs font-semibold text-[#172033]">4 Agents + Supervisor</p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">Shopping, Flights, Hotels, Payments</p>
              </div>
              <div className="os-card p-4">
                <ShieldCheck className="h-4 w-4 text-[#8B5CF6]" />
                <p className="mt-2 text-xs font-semibold text-[#172033]">Permission Gate</p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">Explicit approval before writes</p>
              </div>
              <div className="os-card p-4">
                <Wallet className="h-4 w-4 text-emerald-600" />
                <p className="mt-2 text-xs font-semibold text-[#172033]">Demo Ledger</p>
                <p className="mt-0.5 text-[11px] text-[#64748B]">₹25,000 hackathon sandbox wallet</p>
              </div>
            </div>
          </motion.div>

          {/* Right Auth Card */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="lg:col-span-6"
          >
            <div className="os-card p-6 sm:p-8 max-w-md mx-auto">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-semibold text-[#172033]">
                    {mode === 'login'
                      ? 'Sign in to WebIntentOS'
                      : mode === 'register'
                      ? 'Create your account'
                      : 'Reset password'}
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {mode === 'login'
                      ? 'Access your agents, workflows, and wallet'
                      : mode === 'register'
                      ? 'Start orchestrating tasks with full control'
                      : 'Enter your registered email address'}
                  </p>
                </div>
              </div>

              {errorMsg && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}

              {forgotSent && mode === 'forgot' && (
                <div className="mb-4 rounded-xl border border-[#5B67F1]/25 bg-[#5B67F1]/5 px-3.5 py-2.5 text-xs text-[#172033]">
                  Password reset UI simulated for demo environment. Sign in with the Demo Account below or create a new account.
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label className="micro-label block mb-1.5">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Sharma"
                      className="os-input"
                    />
                  </div>
                )}

                <div>
                  <label className="micro-label block mb-1.5">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="os-input"
                  />
                </div>

                {mode !== 'forgot' && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="micro-label">Password</label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode('forgot');
                            setErrorMsg('');
                          }}
                          className="text-[11px] font-medium text-[#5B67F1] hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="os-input"
                    />
                  </div>
                )}

                <button type="submit" disabled={busy} className="os-btn-primary w-full py-3">
                  <span>
                    {busy
                      ? 'Please wait...'
                      : mode === 'login'
                      ? 'Sign In'
                      : mode === 'register'
                      ? 'Create Account'
                      : 'Send Reset Link'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#E8EDF4]" />
                <span className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Hackathon Demo</span>
                <div className="h-px flex-1 bg-[#E8EDF4]" />
              </div>

              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={busy}
                className="os-btn-accent w-full py-2.5 text-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Instant Demo Account (₹25,000 Sandbox)
              </button>

              <div className="mt-5 text-center text-xs text-[#64748B]">
                {mode === 'login' ? (
                  <>
                    New to WebIntentOS?{' '}
                    <button
                      onClick={() => {
                        setMode('register');
                        setErrorMsg('');
                      }}
                      className="font-semibold text-[#5B67F1] hover:underline"
                    >
                      Create an account
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      onClick={() => {
                        setMode('login');
                        setErrorMsg('');
                      }}
                      className="font-semibold text-[#5B67F1] hover:underline"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
