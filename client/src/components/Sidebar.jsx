import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Terminal,
  Bot,
  GitBranch,
  ShieldCheck,
  ShoppingBag,
  Plane,
  Wallet,
  Receipt,
  History,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/intent-console', label: 'Intent Console', icon: Terminal },
  { to: '/agents', label: 'Agent Command Center', icon: Bot },
  { to: '/workflows', label: 'Workflow Center', icon: GitBranch },
  { to: '/approvals', label: 'Approval Center', icon: ShieldCheck, badgeKey: 'approvals' },
  { to: '/shopping', label: 'Shopping', icon: ShoppingBag },
  { to: '/travel', label: 'Travel', icon: Plane },
  { to: '/wallet', label: 'Wallet', icon: Wallet },
  { to: '/transactions', label: 'Transaction History', icon: Receipt },
  { to: '/activity', label: 'Activity History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const { user, pendingApprovalCount, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-[#E8EDF4] w-64">
      <div>
        <div className="flex items-center justify-between px-5 h-16 border-b border-[#F1F5F9]">
          <BrandLogo />
          {onCloseMobile && (
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-[#64748B] hover:text-[#172033]"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="px-3 py-4 space-y-1 overflow-y-auto max-h-[calc(100vh-12rem)]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `group flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${
                    isActive
                      ? 'bg-[#5B67F1]/[0.08] text-[#5B67F1]'
                      : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badgeKey === 'approvals' && pendingApprovalCount > 0 && (
                  <span className="rounded-full bg-amber-100 text-amber-700 px-2 py-0.5 text-[10px] font-semibold">
                    {pendingApprovalCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#F1F5F9] p-3 space-y-2">
        <div
          onClick={() => {
            navigate('/settings');
            if (onCloseMobile) onCloseMobile();
          }}
          className="flex items-center gap-3 rounded-xl px-3 py-2 cursor-pointer hover:bg-[#F8FAFC] transition-colors"
        >
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#5B67F1] to-[#8B5CF6] text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#172033] truncate">{user?.name || 'User'}</p>
            <p className="text-[11px] text-[#64748B] truncate">{user?.email || ''}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => {
              navigate('/settings');
              if (onCloseMobile) onCloseMobile();
            }}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E8EDF4] py-1.5 text-[11px] font-medium text-[#475569] hover:bg-[#F8FAFC]"
          >
            <Settings className="h-3.5 w-3.5" />
            Account
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-[#E8EDF4] py-1.5 text-[11px] font-medium text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{navContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#172033]/30 backdrop-blur-xs" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
}
