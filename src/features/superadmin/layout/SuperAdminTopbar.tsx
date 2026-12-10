import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Menu,
  Search,
  Bell,
  LogOut,
  ChevronDown,
  Shield,
  User,
  Settings,
  Layers,
  Sparkles,
  Command,
} from 'lucide-react';
import { useSuperAdminAuthStore } from '../auth/superAdminAuthStore';
import StatusPill from '../components/shared/StatusPill';

export interface SuperAdminTopbarProps {
  onOpenMobileSidebar: () => void;
  onOpenCommandPalette: () => void;
}

export default function SuperAdminTopbar({
  onOpenMobileSidebar,
  onOpenCommandPalette,
}: SuperAdminTopbarProps) {
  const navigate = useNavigate();
  const { user, logout } = useSuperAdminAuthStore();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isPlatformMenuOpen, setIsPlatformMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  const profileRef = useRef<HTMLDivElement>(null);
  const platformMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
      if (platformMenuRef.current && !platformMenuRef.current.contains(e.target as Node)) {
        setIsPlatformMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotificationOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/superadmin/login', { replace: true });
  };

  const userRole = user?.role === 'owner' ? 'platform_owner' : user?.role || 'platform_owner';
  const roleDisplay = {
    platform_owner: 'Owner',
    support: 'Support',
    billing: 'Billing',
    owner: 'Owner',
  }[userRole] || 'Staff';

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'SA';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E7EAE6] px-4 sm:px-6 flex items-center justify-between gap-4 select-none">
      {/* Left: Mobile hamburger & Global ⌘K Search Button */}
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 text-[#6B7770] hover:text-[#14201C] rounded-xl hover:bg-[#F8F9F7]"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* ⌘K Search Trigger Input */}
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="w-full flex items-center justify-between gap-3 h-10 px-3.5 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7] text-[#6B7770] hover:border-[#3A8A55]/40 hover:bg-white text-xs transition-all shadow-xs group cursor-pointer"
        >
          <div className="flex items-center gap-2.5 truncate">
            <Search className="w-4 h-4 text-[#6B7770] group-hover:text-[#3A8A55] transition-colors shrink-0" />
            <span className="truncate">Search companies, subscriptions, pages...</span>
          </div>
          <div className="hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-[#E7EAE6] bg-white text-[10px] font-mono font-medium text-[#6B7770]">
            <Command className="w-3 h-3" />
            <span>K</span>
          </div>
        </button>
      </div>

      {/* Right: Platform Switcher, Notifications, User Avatar */}
      <div className="flex items-center gap-3">
        {/* Platform Dropdown */}
        <div className="relative" ref={platformMenuRef}>
          <button
            type="button"
            onClick={() => setIsPlatformMenuOpen(!isPlatformMenuOpen)}
            className="hidden md:flex items-center gap-2 h-9 px-3 rounded-xl border border-[#E7EAE6] text-xs font-semibold text-[#14201C] hover:bg-[#F8F9F7] transition-all cursor-pointer"
          >
            <span className="w-2 h-2 rounded-full bg-[#52B183]" />
            <span>Platform Fleet</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#6B7770]" />
          </button>

          {isPlatformMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E7EAE6] bg-white shadow-xl py-1.5 text-xs z-50">
              <div className="px-3.5 py-2 border-b border-[#E7EAE6] font-semibold text-[#14201C]">
                Platform Status
                <div className="text-[11px] font-normal text-emerald-700 mt-0.5">
                  ● All 5 customer tenants operational
                </div>
              </div>
              <Link
                to="/superadmin/companies"
                onClick={() => setIsPlatformMenuOpen(false)}
                className="flex items-center justify-between px-3.5 py-2 text-[#14201C] hover:bg-[#F8F9F7]"
              >
                <span>View Tenant Workspaces</span>
                <span className="font-mono text-[#6B7770]">5 active</span>
              </Link>
              <Link
                to="/superadmin/subscriptions"
                onClick={() => setIsPlatformMenuOpen(false)}
                className="flex items-center justify-between px-3.5 py-2 text-[#14201C] hover:bg-[#F8F9F7]"
              >
                <span>Active Subscriptions</span>
                <span className="font-mono text-[#6B7770]">5</span>
              </Link>
              <div className="my-1 border-t border-[#E7EAE6]" />
              <Link
                to="/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsPlatformMenuOpen(false)}
                className="block px-3.5 py-2 text-[#3A8A55] font-semibold hover:bg-emerald-50"
              >
                Open Customer Portal ↗
              </Link>
            </div>
          )}
        </div>

        {/* Notifications Bell */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setIsNotificationOpen(!isNotificationOpen)}
            className="relative p-2 rounded-xl text-[#6B7770] hover:text-[#14201C] hover:bg-[#F8F9F7] transition-colors cursor-pointer"
            aria-label="Platform Alerts"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 border border-white" />
          </button>

          {isNotificationOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#E7EAE6] bg-white shadow-xl p-4 text-xs z-50">
              <div className="flex items-center justify-between pb-3 border-b border-[#E7EAE6] mb-3">
                <span className="font-bold text-[#14201C]">Platform Alerts</span>
                <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold">
                  2 unread
                </span>
              </div>
              <div className="space-y-3">
                <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-100 space-y-1">
                  <div className="font-semibold text-amber-900">3 Trials Expiring Soon</div>
                  <div className="text-[11px] text-amber-800/80">
                    Alderway Labs and 2 others reach end of 14-day trial in 14 days.
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-50/60 border border-rose-100 space-y-1">
                  <div className="font-semibold text-rose-900">2 Open Support Tickets</div>
                  <div className="text-[11px] text-rose-800/80">
                    High priority ticket pending response for Max Lab.
                  </div>
                </div>
              </div>
              <div className="mt-3 pt-2 border-t border-[#E7EAE6] text-center">
                <Link
                  to="/superadmin/support"
                  onClick={() => setIsNotificationOpen(false)}
                  className="text-xs font-semibold text-[#3A8A55] hover:underline"
                >
                  View Support Queue →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-[#F8F9F7] transition-all cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#0F2D2A] to-[#3A8A55] text-white flex items-center justify-center font-bold text-xs shadow-xs">
              {initials}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-bold text-[#14201C] truncate max-w-[120px]">
                {user?.name || 'Platform Admin'}
              </div>
              <div className="text-[10px] text-[#6B7770] font-medium capitalize">
                {roleDisplay}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#6B7770]" />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#E7EAE6] bg-white shadow-xl py-1.5 text-xs z-50">
              <div className="px-3.5 py-2.5 border-b border-[#E7EAE6]">
                <div className="font-semibold text-[#14201C]">{user?.name}</div>
                <div className="text-[11px] text-[#6B7770] truncate">{user?.email}</div>
                <div className="mt-1.5">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-[#3A8A55] border border-emerald-200">
                    Role: {roleDisplay}
                  </span>
                </div>
              </div>

              <Link
                to="/superadmin/settings"
                onClick={() => setIsProfileOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-[#14201C] hover:bg-[#F8F9F7]"
              >
                <Settings className="w-4 h-4 text-[#6B7770]" />
                <span>Console Settings</span>
              </Link>

              <Link
                to="/superadmin/_components"
                onClick={() => setIsProfileOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-[#14201C] hover:bg-[#F8F9F7]"
              >
                <Sparkles className="w-4 h-4 text-[#C9A24B]" />
                <span>Component Gallery</span>
              </Link>

              <div className="my-1 border-t border-[#E7EAE6]" />

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-rose-600 hover:bg-rose-50 text-left cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

