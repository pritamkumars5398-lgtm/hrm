import React, { useState, useEffect } from 'react';
import { NavLink, useLocation, Link } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  Building2,
  Plus,
  Archive,
  CreditCard,
  Bell,
  Layers,
  FileText,
  Mail,
  Headphones,
  Users,
  BarChart3,
  Shield,
  Settings,
  Compass,
  X,
  ExternalLink,
} from 'lucide-react';
import Logo from '@/shared/components/Logo';
import { useSuperAdminAuthStore } from '../auth/superAdminAuthStore';
import { superAdminDashboardService } from '../services/dashboardService';

interface NavItemDef {
  title: string;
  path: string;
  icon: React.ElementType;
  badge?: string | number;
  badgeColor?: string;
  roles?: string[];
}

interface NavGroupDef {
  key: string;
  title: string;
  items: NavItemDef[];
  roles?: string[];
}

const SIDEBAR_GROUPS: NavGroupDef[] = [
  {
    key: 'overview',
    title: 'OVERVIEW',
    items: [
      { title: 'Dashboard', path: '/superadmin', icon: LayoutDashboard },
    ],
  },
  {
    key: 'companies',
    title: 'COMPANIES',
    roles: ['platform_owner', 'billing'],
    items: [
      { title: 'All Companies', path: '/superadmin/companies', icon: Building2 },
      { title: 'Add Company', path: '/superadmin/companies/new', icon: Plus, roles: ['platform_owner'] },
      { title: 'Deleted / Archived', path: '/superadmin/companies/archived', icon: Archive, roles: ['platform_owner'] },
    ],
  },
  {
    key: 'billing',
    title: 'SUBSCRIPTIONS & BILLING',
    roles: ['platform_owner', 'billing'],
    items: [
      { title: 'Subscriptions', path: '/superadmin/subscriptions', icon: CreditCard },
      {
        title: 'Expiring Soon',
        path: '/superadmin/subscriptions/expiring',
        icon: Bell,
      },
      { title: 'Plans', path: '/superadmin/plans', icon: Layers },
      { title: 'Payments & Invoices', path: '/superadmin/invoices', icon: FileText },
    ],
  },
  {
    key: 'communication',
    title: 'COMMUNICATION',
    roles: ['platform_owner', 'billing'],
    items: [
      { title: 'Reminders & Templates', path: '/superadmin/communication/templates', icon: Mail },
      { title: 'Message Logs', path: '/superadmin/communication/logs', icon: FileText },
      { title: 'Platform Announcements', path: '/superadmin/communication/announcements', icon: Bell },
    ],
  },
  {
    key: 'support',
    title: 'SUPPORT & GROWTH',
    roles: ['platform_owner', 'support'],
    items: [
      {
        title: 'Support Tickets',
        path: '/superadmin/support',
        icon: Headphones,
      },
      { title: 'Enquiries / Leads', path: '/superadmin/enquiries', icon: Users },
    ],
  },
  {
    key: 'platform',
    title: 'PLATFORM',
    roles: ['platform_owner'],
    items: [
      { title: 'Analytics & Reports', path: '/superadmin/analytics', icon: BarChart3 },
      { title: 'Audit Logs', path: '/superadmin/audit-logs', icon: Shield },
      { title: 'Team & Roles', path: '/superadmin/team', icon: Users },
      { title: 'Settings', path: '/superadmin/settings', icon: Settings },
      { title: 'Component Gallery', path: '/superadmin/_components', icon: Compass },
    ],
  },
];

export default function SuperAdminSidebar({
  onCloseMobile,
}: {
  onCloseMobile?: () => void;
}) {
  const { pathname } = useLocation();
  const { user } = useSuperAdminAuthStore();

  const userRole = user?.role === 'owner' ? 'platform_owner' : user?.role || 'platform_owner';

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    overview: true,
    companies: true,
    billing: true,
    communication: true,
    support: true,
    platform: true,
  });

  const [liveBadges, setLiveBadges] = useState<{
    openTickets?: number;
    newEnquiries?: number;
    expiringSoon?: number;
  }>({});

  useEffect(() => {
    superAdminDashboardService
      .getBadges()
      .then((b) => setLiveBadges(b))
      .catch(() => {});
  }, [pathname]);

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Filter groups according to user role
  const filteredGroups = SIDEBAR_GROUPS.filter((g) => {
    if (userRole === 'platform_owner') return true;
    if (g.roles && !g.roles.includes(userRole)) return false;
    return true;
  });

  return (
    <aside className="w-64 h-full flex flex-col bg-white border-r border-[#E7EAE6] select-none">
      {/* Sidebar Header */}
      <div className="h-16 flex items-center justify-between px-5 border-b border-[#E7EAE6]">
        <Link to="/superadmin" className="flex items-center gap-2.5">
          <Logo />
          <div>
            <div className="font-display font-extrabold text-[15px] text-[#14201C] tracking-tight leading-none">
              Keystone
            </div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#3A8A55] mt-0.5">
              SuperAdmin
            </div>
          </div>
        </Link>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-[#6B7770] hover:text-[#14201C] rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-6">
        {filteredGroups.map((group) => {
          // Filter items by role
          const items = group.items.filter((item) => {
            if (userRole === 'platform_owner') return true;
            if (item.roles && !item.roles.includes(userRole)) return false;
            return true;
          });

          if (items.length === 0) return null;
          const isOpen = openGroups[group.key] ?? true;

          return (
            <div key={group.key} className="space-y-1">
              {/* Group Header */}
              <button
                type="button"
                onClick={() => toggleGroup(group.key)}
                className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-bold tracking-wider text-[#6B7770] uppercase hover:text-[#14201C] transition-colors cursor-pointer"
              >
                <span>{group.title}</span>
                <span className="text-[#6B7770]/70">
                  {isOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                </span>
              </button>

              {/* Group Items */}
              {isOpen && (
                <div className="space-y-0.5 mt-1">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.path === '/superadmin'
                        ? pathname === '/superadmin'
                        : pathname === item.path || pathname.startsWith(`${item.path}/`);

                    let badge = item.badge;
                    let badgeColor = item.badgeColor;

                    if (item.path === '/superadmin/support') {
                      badge = liveBadges.openTickets && liveBadges.openTickets > 0 ? liveBadges.openTickets : undefined;
                      badgeColor = 'bg-rose-100 text-rose-800 border-rose-200';
                    } else if (item.path === '/superadmin/enquiries') {
                      badge = liveBadges.newEnquiries && liveBadges.newEnquiries > 0 ? liveBadges.newEnquiries : undefined;
                      badgeColor = 'bg-purple-100 text-purple-800 border-purple-200';
                    } else if (item.path === '/superadmin/subscriptions/expiring') {
                      badge = liveBadges.expiringSoon && liveBadges.expiringSoon > 0 ? liveBadges.expiringSoon : undefined;
                      badgeColor = 'bg-amber-100 text-amber-800 border-amber-200';
                    }

                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        onClick={onCloseMobile}
                        className={`group flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                          isActive
                            ? 'bg-[#3A8A55] text-white font-semibold shadow-xs'
                            : 'text-[#14201C] hover:bg-[#F8F9F7]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <Icon
                            className={`w-4 h-4 shrink-0 transition-colors ${
                              isActive ? 'text-white' : 'text-[#6B7770] group-hover:text-[#14201C]'
                            }`}
                          />
                          <span className="truncate">{item.title}</span>
                        </div>

                        {badge !== undefined && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${
                              isActive
                                ? 'bg-white/20 text-white border-white/30'
                                : badgeColor || 'bg-zinc-100 text-zinc-700 border-zinc-200'
                            }`}
                          >
                            {badge}
                          </span>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Sidebar Footer: Switch back to tenant app */}
      <div className="p-3 border-t border-[#E7EAE6] bg-[#F8F9F7]/70">
        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3 py-2 rounded-xl text-xs text-[#6B7770] hover:text-[#14201C] hover:bg-white border border-transparent hover:border-[#E7EAE6] transition-all"
        >
          <div className="flex items-center gap-2 truncate">
            <Building2 className="w-4 h-4 text-[#3A8A55]" />
            <span className="font-medium truncate">View Tenant App</span>
          </div>
          <ExternalLink className="w-3.5 h-3.5 text-[#6B7770]" />
        </Link>
      </div>
    </aside>
  );
}

