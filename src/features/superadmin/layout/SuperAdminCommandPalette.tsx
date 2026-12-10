import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  LayoutDashboard,
  Building2,
  CreditCard,
  Bell,
  Headphones,
  BarChart3,
  Settings,
  Plus,
  Archive,
  Layers,
  FileText,
  Mail,
  Shield,
  Users,
  Compass,
  ArrowRight,
  X,
} from 'lucide-react';
import { useSuperAdminAuthStore } from '../auth/superAdminAuthStore';
import { superAdminCompaniesService, type CompanyItem } from '../services/companiesService';

interface CommandItem {
  id: string;
  title: string;
  path: string;
  category: 'Overview' | 'Companies' | 'Subscriptions & Billing' | 'Communication' | 'Support & Growth' | 'Platform';
  icon: React.ElementType;
  roles?: string[];
  shortcut?: string;
}

const COMMANDS: CommandItem[] = [
  // Overview
  { id: 'dash', title: 'Dashboard', path: '/superadmin', category: 'Overview', icon: LayoutDashboard },

  // Companies
  { id: 'comp-all', title: 'All Companies', path: '/superadmin/companies', category: 'Companies', icon: Building2, roles: ['platform_owner', 'billing'] },
  { id: 'comp-add', title: 'Add New Company', path: '/superadmin/companies/new', category: 'Companies', icon: Plus, roles: ['platform_owner'] },
  { id: 'comp-arch', title: 'Deleted / Archived Companies', path: '/superadmin/companies/archived', category: 'Companies', icon: Archive, roles: ['platform_owner'] },

  // Subscriptions & Billing
  { id: 'sub-all', title: 'Subscriptions Fleet', path: '/superadmin/subscriptions', category: 'Subscriptions & Billing', icon: CreditCard, roles: ['platform_owner', 'billing'] },
  { id: 'sub-exp', title: 'Expiring Soon Subscriptions', path: '/superadmin/subscriptions/expiring', category: 'Subscriptions & Billing', icon: Bell, roles: ['platform_owner', 'billing'] },
  { id: 'sub-plans', title: 'Plans & Pricing Matrix', path: '/superadmin/plans', category: 'Subscriptions & Billing', icon: Layers, roles: ['platform_owner', 'billing'] },
  { id: 'sub-inv', title: 'Payments & Invoices', path: '/superadmin/invoices', category: 'Subscriptions & Billing', icon: FileText, roles: ['platform_owner', 'billing'] },

  // Communication
  { id: 'com-rem', title: 'Reminders & Message Templates', path: '/superadmin/communication/templates', category: 'Communication', icon: Mail, roles: ['platform_owner', 'billing'] },
  { id: 'com-log', title: 'Communication Message Logs', path: '/superadmin/communication/logs', category: 'Communication', icon: FileText, roles: ['platform_owner', 'billing'] },
  { id: 'com-ann', title: 'Platform Announcements', path: '/superadmin/communication/announcements', category: 'Communication', icon: Bell, roles: ['platform_owner'] },

  // Support & Growth
  { id: 'sup-tic', title: 'Support Tickets', path: '/superadmin/support', category: 'Support & Growth', icon: Headphones, roles: ['platform_owner', 'support'] },
  { id: 'sup-enq', title: 'Enquiries & Sales Leads', path: '/superadmin/enquiries', category: 'Support & Growth', icon: Users, roles: ['platform_owner', 'support'] },

  // Platform
  { id: 'plt-anl', title: 'Analytics & Revenue Reports', path: '/superadmin/analytics', category: 'Platform', icon: BarChart3, roles: ['platform_owner'] },
  { id: 'plt-aud', title: 'Platform Audit Logs', path: '/superadmin/audit-logs', category: 'Platform', icon: Shield, roles: ['platform_owner'] },
  { id: 'plt-tem', title: 'Platform Team & Roles', path: '/superadmin/team', category: 'Platform', icon: Users, roles: ['platform_owner'] },
  { id: 'plt-set', title: 'Platform Settings & Gateways', path: '/superadmin/settings', category: 'Platform', icon: Settings, roles: ['platform_owner'] },
  { id: 'plt-gal', title: 'Component Design Gallery', path: '/superadmin/_components', category: 'Platform', icon: Compass, roles: ['platform_owner'] },
];

export default function SuperAdminCommandPalette({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { user } = useSuperAdminAuthStore();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [matchingCompanies, setMatchingCompanies] = useState<CompanyItem[]>([]);
  const [isSearchingCompanies, setIsSearchingCompanies] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const userRole = user?.role === 'owner' ? 'platform_owner' : user?.role || 'platform_owner';

  const filteredCommands = COMMANDS.filter((cmd) => {
    // Role check
    if (cmd.roles && userRole !== 'platform_owner' && !cmd.roles.includes(userRole)) {
      return false;
    }
    // Query check
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      cmd.title.toLowerCase().includes(q) ||
      cmd.category.toLowerCase().includes(q) ||
      cmd.path.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setMatchingCompanies([]);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
    if (query.trim().length >= 2) {
      setIsSearchingCompanies(true);
      superAdminCompaniesService
        .list({ search: query.trim(), limit: 5 })
        .then((res) => {
          setMatchingCompanies(res.companies || []);
        })
        .catch(() => {
          setMatchingCompanies([]);
        })
        .finally(() => {
          setIsSearchingCompanies(false);
        });
    } else {
      setMatchingCompanies([]);
    }
  }, [query]);

  const handleSelect = (cmd: CommandItem) => {
    navigate(cmd.path);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredCommands.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % Math.max(1, filteredCommands.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        handleSelect(filteredCommands[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/50 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: -10 }}
          className="w-full max-w-xl bg-white rounded-2xl border border-[#E7EAE6] shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Search Input */}
          <div className="relative border-b border-[#E7EAE6] p-4 flex items-center gap-3">
            <Search className="w-5 h-5 text-[#6B7770]" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search platform console pages, commands (e.g. Subscriptions, Add Company)..."
              className="w-full bg-transparent text-sm text-[#14201C] placeholder:text-[#6B7770]/60 focus:outline-none"
            />
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-[#6B7770] hover:text-[#14201C] rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* List of Results */}
          <div className="max-h-80 overflow-y-auto p-2 divide-y divide-transparent">
            {/* Matching Companies from Database */}
            {matchingCompanies.length > 0 && (
              <div className="mb-2">
                <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#3A8A55]">
                  Customer Companies ({matchingCompanies.length})
                </div>
                {matchingCompanies.map((comp) => (
                  <div
                    key={comp.id}
                    onClick={() => {
                      navigate(`/superadmin/companies/${comp.id}`);
                      onClose();
                    }}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer hover:bg-emerald-50/70 text-[#14201C]"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                        <Building2 className="w-3.5 h-3.5" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold">{comp.name}</div>
                        <div className="text-[11px] text-[#6B7770]">
                          /{comp.slug} • {comp.adminEmail}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#3A8A55] text-xs font-semibold">
                      <span>View</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {filteredCommands.length === 0 && matchingCompanies.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#6B7770]">
                {isSearchingCompanies ? 'Searching platform...' : `No results found matching "${query}"`}
              </div>
            ) : (
              filteredCommands.map((cmd, idx) => {
                const Icon = cmd.icon;
                const isSelected = idx === selectedIndex;

                return (
                  <div
                    key={cmd.id}
                    onClick={() => handleSelect(cmd)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50 text-[#3A8A55] font-semibold'
                        : 'text-[#14201C] hover:bg-[#F8F9F7]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                          isSelected
                            ? 'bg-[#3A8A55] text-white'
                            : 'bg-[#F8F9F7] text-[#6B7770] border border-[#E7EAE6]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-sm font-medium">{cmd.title}</div>
                        <div className="text-[11px] text-[#6B7770] font-normal">{cmd.category}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-[#6B7770] font-mono opacity-60">
                        {cmd.path}
                      </span>
                      {isSelected && <ArrowRight className="w-3.5 h-3.5 text-[#3A8A55]" />}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Navigation Hints */}
          <div className="px-4 py-2.5 bg-[#F8F9F7] border-t border-[#E7EAE6] flex items-center justify-between text-[11px] text-[#6B7770]">
            <div className="flex items-center gap-3">
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#E7EAE6] text-[10px] font-mono shadow-xs">↑↓</kbd> navigate
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#E7EAE6] text-[10px] font-mono shadow-xs">↵</kbd> select
              </span>
              <span>
                <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#E7EAE6] text-[10px] font-mono shadow-xs">esc</kbd> close
              </span>
            </div>
            <span className="font-semibold text-emerald-800">⌘K Quick Jump</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

