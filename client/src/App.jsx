import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import DashboardLayout from './components/DashboardLayout';
import LoadingState from './components/LoadingState';

import AuthPage from './pages/AuthPage';
import OverviewPage from './pages/OverviewPage';
import IntentConsolePage from './pages/IntentConsolePage';
import AgentCommandCenterPage from './pages/AgentCommandCenterPage';
import WorkflowCenterPage from './pages/WorkflowCenterPage';
import ApprovalCenterPage from './pages/ApprovalCenterPage';
import ShoppingPage from './pages/ShoppingPage';
import TravelPage from './pages/TravelPage';
import WalletPage from './pages/WalletPage';
import TransactionHistoryPage from './pages/TransactionHistoryPage';
import ActivityHistoryPage from './pages/ActivityHistoryPage';
import SettingsPage from './pages/SettingsPage';

function ProtectedShell({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC]">
        <div className="w-full max-w-2xl">
          <LoadingState rows={3} label="Initializing WebIntentOS session..." />
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace />;
  return <DashboardLayout>{children}</DashboardLayout>;
}

function PublicAuthRoute() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return <AuthPage />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<PublicAuthRoute />} />
            <Route path="/" element={<ProtectedShell><OverviewPage /></ProtectedShell>} />
            <Route path="/intent-console" element={<ProtectedShell><IntentConsolePage /></ProtectedShell>} />
            <Route path="/agents" element={<ProtectedShell><AgentCommandCenterPage /></ProtectedShell>} />
            <Route path="/workflows" element={<ProtectedShell><WorkflowCenterPage /></ProtectedShell>} />
            <Route path="/approvals" element={<ProtectedShell><ApprovalCenterPage /></ProtectedShell>} />
            <Route path="/shopping" element={<ProtectedShell><ShoppingPage /></ProtectedShell>} />
            <Route path="/travel" element={<ProtectedShell><TravelPage /></ProtectedShell>} />
            <Route path="/wallet" element={<ProtectedShell><WalletPage /></ProtectedShell>} />
            <Route path="/transactions" element={<ProtectedShell><TransactionHistoryPage /></ProtectedShell>} />
            <Route path="/activity" element={<ProtectedShell><ActivityHistoryPage /></ProtectedShell>} />
            <Route path="/settings" element={<ProtectedShell><SettingsPage /></ProtectedShell>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
