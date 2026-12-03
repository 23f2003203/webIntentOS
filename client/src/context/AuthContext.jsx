import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const fetchCounts = useCallback(async () => {
    try {
      const [appRes, notifRes] = await Promise.all([
        api.get('/approvals/pending'),
        api.get('/notifications'),
      ]);
      setPendingApprovalCount(appRes.data.data.approvals?.length || 0);
      setUnreadNotificationCount(notifRes.data.data.unreadCount || 0);
    } catch {
      // ignore background count errors
    }
  }, []);

  const loadSession = useCallback(async () => {
    const token = localStorage.getItem('webintentos_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data.user);
      setWallet(res.data.data.wallet);
      connectSocket(token);
      await fetchCounts();
    } catch {
      localStorage.removeItem('webintentos_token');
      setUser(null);
      setWallet(null);
    } finally {
      setLoading(false);
    }
  }, [fetchCounts]);

  useEffect(() => {
    loadSession();

    const handleUnauth = () => {
      setUser(null);
      setWallet(null);
      disconnectSocket();
    };
    window.addEventListener('webintentos:unauthorized', handleUnauth);
    return () => window.removeEventListener('webintentos:unauthorized', handleUnauth);
  }, [loadSession]);

  useEffect(() => {
    const token = localStorage.getItem('webintentos_token');
    if (!user || !token) return;

    const socket = connectSocket(token);
    if (!socket) return;

    const onWalletUpdate = (payload) => {
      setWallet((prev) => (prev ? { ...prev, ...payload } : payload));
    };

    const onNotification = (notif) => {
      setUnreadNotificationCount((c) => c + 1);
      const toastType =
        notif.type === 'PAYMENT_FAILED' || notif.type === 'AGENT_FAILED'
          ? 'error'
          : notif.type === 'PAYMENT_SUCCESS' || notif.type === 'WORKFLOW_COMPLETED'
          ? 'success'
          : notif.type === 'APPROVAL_REQUIRED'
          ? 'warning'
          : 'info';
      addToast({ title: notif.title, message: notif.message, type: toastType });
    };

    const onApprovalUpdate = () => {
      fetchCounts();
    };

    socket.on('wallet:update', onWalletUpdate);
    socket.on('notification:new', onNotification);
    socket.on('approval:update', onApprovalUpdate);

    return () => {
      socket.off('wallet:update', onWalletUpdate);
      socket.off('notification:new', onNotification);
      socket.off('approval:update', onApprovalUpdate);
    };
  }, [user, addToast, fetchCounts]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const { token, user: u, wallet: w } = res.data.data;
    localStorage.setItem('webintentos_token', token);
    setUser(u);
    setWallet(w);
    connectSocket(token);
    await fetchCounts();
    return u;
  };

  const register = async (name, email, password) => {
    const res = await api.post('/auth/register', { name, email, password });
    const { token, user: u, wallet: w } = res.data.data;
    localStorage.setItem('webintentos_token', token);
    setUser(u);
    setWallet(w);
    connectSocket(token);
    await fetchCounts();
    return u;
  };

  const loginDemo = async () => {
    const res = await api.post('/auth/demo');
    const { token, user: u, wallet: w } = res.data.data;
    localStorage.setItem('webintentos_token', token);
    setUser(u);
    setWallet(w);
    connectSocket(token);
    await fetchCounts();
    return u;
  };

  const logout = () => {
    localStorage.removeItem('webintentos_token');
    disconnectSocket();
    setUser(null);
    setWallet(null);
    setPendingApprovalCount(0);
    setUnreadNotificationCount(0);
  };

  const refreshWallet = async () => {
    try {
      const res = await api.get('/wallet');
      setWallet(res.data.data.wallet);
    } catch {
      // ignore
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        wallet,
        setWallet,
        loading,
        pendingApprovalCount,
        unreadNotificationCount,
        setUnreadNotificationCount,
        fetchCounts,
        refreshWallet,
        login,
        register,
        loginDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
