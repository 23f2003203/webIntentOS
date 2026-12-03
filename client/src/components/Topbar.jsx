import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Menu, Wallet, ChevronRight, User, Settings, LogOut } from 'lucide-react';
import NotificationDropdown from './NotificationDropdown';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../utils/formatters';

const ROUTE_META = {
  '/': { title: 'Overview', crumb: 'Dashboard' },
  '/intent-console': { title: 'Intent Console', crumb: 'Natural Language OS' },
  '/agents': { title: 'Agent Command Center', crumb: 'Specialized Agents' },
  '/workflows': { title: 'Workflow Center', crumb: 'Orchestration' },
  '/approvals': { title: 'Approval Center', crumb: 'Permissions & Control' },
  '/shopping': { title: 'Shopping', crumb: 'Catalogue & Cart' },
  '/travel': { title: 'Travel', crumb: 'Simulated Flights & Hotels' },
  '/wallet': { title: 'Demo Wallet', crumb: 'Sandbox Ledger' },
  '/transactions': { title: 'Transaction History', crumb: 'Immutable Ledger' },
  '/activity': { title: 'Activity History', crumb: 'Audit Trail' },
  '/settings': { title: 'Settings', crumb: 'Preferences & Providers' },
};

export default function Topbar({ onOpenMobile }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, wallet, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const meta = ROUTE_META[pathname] || { title: 'WebIntentOS', crumb: 'Workspace' };

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-md border-b border-[#E8EDF4] px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobile}
          className="lg:hidden h-9 w-9 rounded-xl border border-[#E8EDF4] flex items-center justify-center text-[#475569] hover:text-[#172033]"
          aria-label="Open navigation"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] text-[#64748B]">
            <span>WebIntentOS</span>
            <ChevronRight className="h-3 w-3" />
            <span className="text-[#5B67F1] font-medium">{meta.crumb}</span>
          </div>
          <h1 className="text-base sm:text-lg font-semibold tracking-tight text-[#172033] truncate">
            {meta.title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <Link
          to="/wallet"
          className="hidden sm:inline-flex items-center gap-2 rounded-full border border-[#E8EDF4] bg-[#F8FAFC] px-3.5 py-1.5 text-xs font-medium text-[#172033] hover:border-[#5B67F1]/40 transition-colors"
        >
          <Wallet className="h-3.5 w-3.5 text-[#5B67F1]" />
          <span className="text-[#64748B]">Demo:</span>
          <span className="font-semibold">{formatINR(wallet?.balance || 0)}</span>
        </Link>

        <NotificationDropdown />

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="flex items-center gap-2 rounded-full border border-[#E8EDF4] bg-white p-1 pr-3 hover:border-[#CBD5E1] transition-colors"
          >
            <div className="h-7 w-7 rounded-full bg-gradient-to-br from-[#5B67F1] to-[#8B5CF6] text-white text-xs font-semibold flex items-center justify-center">
              {user?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <span className="hidden md:inline text-xs font-medium text-[#172033] max-w-[110px] truncate">
              {user?.name || 'User'}
            </span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-[#E8EDF4] bg-white shadow-xl p-1.5 z-40 text-xs">
              <div className="px-3 py-2 border-b border-[#F1F5F9]">
                <p className="font-semibold text-[#172033] truncate">{user?.name}</p>
                <p className="text-[11px] text-[#64748B] truncate">{user?.email}</p>
              </div>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/settings');
                }}
                className="mt-1 w-full flex items-center gap-2 rounded-xl px-3 py-2 text-[#475569] hover:bg-[#F8FAFC] hover:text-[#172033]"
              >
                <User className="h-3.5 w-3.5" />
                Profile
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/settings');
                }}
                className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-[#475569] hover:bg-[#F8FAFC] hover:text-[#172033]"
              >
                <Settings className="h-3.5 w-3.5" />
                Settings
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  logout();
                  navigate('/auth');
                }}
                className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
