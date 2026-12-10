import React, { useEffect, useState, useMemo } from 'react';
import {
  Layers,
  Check,
  X,
  Sparkles,
  Save,
  Building2,
  Users,
  HardDrive,
  Shield,
  Clock,
  AlertTriangle,
  Search,
  CheckCircle2,
  Lock,
  ArrowRight,
  TrendingUp,
  CreditCard,
  Zap,
  Crown,
  FileSpreadsheet,
  Headphones,
  Sliders,
  DollarSign,
  GraduationCap,
  Bot,
  MessageSquare,
  ShieldAlert,
  Smartphone,
  Globe,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import { plansService, type PlanFeatureConfig } from '../services/plansService';
import { useToast } from '../components/shared/Toast';

export interface FeatureItem {
  key: string;
  label: string;
  description: string;
  category: 'core' | 'payroll' | 'talent' | 'workflows' | 'intelligence';
  tiered: boolean;
  options?: string[];
}

export const ALL_FEATURES_LIST: FeatureItem[] = [
  // Core HR & Operations
  {
    key: 'dashboard',
    label: 'Real-time Executive Dashboard',
    description: 'Centralized headcount, leave calendars, and daily KPI counters.',
    category: 'core',
    tiered: false,
  },
  {
    key: 'employees',
    label: 'Core HR & Employee Directory',
    description: 'Complete employee profiles, emergency contacts, and departments.',
    category: 'core',
    tiered: false,
  },
  {
    key: 'attendance',
    label: 'Attendance & GPS Geofencing',
    description: 'Web check-ins, biometric integrations, and location geofencing.',
    category: 'core',
    tiered: false,
  },
  {
    key: 'leave',
    label: 'Leave Management & Balances',
    description: 'Custom leave types, accrual calculations, and multi-tier approvals.',
    category: 'core',
    tiered: false,
  },
  {
    key: 'documents',
    label: 'Company Document Vault',
    description: 'Secure digital document uploads, contracts, and policy storage.',
    category: 'core',
    tiered: false,
  },
  {
    key: 'announcements',
    label: 'Platform Noticeboard & News',
    description: 'Organization-wide broadcast notices and targeted announcements.',
    category: 'core',
    tiered: false,
  },
  {
    key: 'notifications',
    label: 'Real-time Multi-Channel Alerts',
    description: 'In-app notification center with email dispatches for requests.',
    category: 'core',
    tiered: false,
  },
  {
    key: 'mobile_app',
    label: 'iOS & Android Flutter Employee App',
    description: 'Native mobile self-service app with biometric check-in.',
    category: 'core',
    tiered: false,
  },

  // Payroll & Statutory
  {
    key: 'payroll',
    label: 'Payroll Calculation Engine',
    description: 'Automated salary structures, payslip generation, and tax regimes.',
    category: 'payroll',
    tiered: true,
    options: ['basic', 'full'],
  },
  {
    key: 'expense_claims',
    label: 'Expense Reimbursements & Receipts',
    description: 'Employee expense submissions, receipt OCR, and approval flows.',
    category: 'payroll',
    tiered: false,
  },
  {
    key: 'statutory_compliance',
    label: 'Statutory Compliance Vault',
    description: 'Provident Fund (PF), ESI, Professional Tax, and Form 16 reports.',
    category: 'payroll',
    tiered: false,
  },

  // Talent & Learning
  {
    key: 'performance',
    label: 'Performance Reviews & OKRs',
    description: 'Quarterly review cycles, self-evaluations, and 360° manager ratings.',
    category: 'talent',
    tiered: false,
  },
  {
    key: 'recruitment_ats',
    label: 'Recruitment & Candidate Pipeline',
    description: 'Job postings, applicant tracking (ATS), and interview scheduling.',
    category: 'talent',
    tiered: false,
  },
  {
    key: 'lms_academy',
    label: 'LMS & Training Academy',
    description: 'Course libraries, mandatory onboarding tracks, and certifications.',
    category: 'talent',
    tiered: false,
  },

  // Digital Workflows
  {
    key: 'form_builder',
    label: 'Custom Digital Form Builder',
    description: 'Drag-and-drop form creator for feedback, surveys, and requests.',
    category: 'workflows',
    tiered: false,
  },
  {
    key: 'workflow_engine',
    label: 'Custom Approval Workflow Engine',
    description: 'Conditional multi-level approval chains across any module.',
    category: 'workflows',
    tiered: false,
  },
  {
    key: 'asset_control',
    label: 'IT & Hardware Asset Control',
    description: 'Laptop and equipment allocations, serial tracking, and returns.',
    category: 'workflows',
    tiered: false,
  },
  {
    key: 'engagement',
    label: 'Employee Helpdesk & Grievance',
    description: 'Ticketing queue for IT and HR queries with SLA tracking.',
    category: 'workflows',
    tiered: false,
  },

  // Intelligence & Platform
  {
    key: 'reports',
    label: 'Reports & Analytics Engine',
    description: 'Headcount trends, attrition reports, and automated Excel exports.',
    category: 'intelligence',
    tiered: true,
    options: ['basic', 'advanced', 'custom'],
  },
  {
    key: 'ai_copilot',
    label: 'Keystone AI HR Copilot',
    description: 'Generative AI HR assistant for drafting policies and policy inquiries.',
    category: 'intelligence',
    tiered: true,
    options: ['none', 'limited', 'full'],
  },
  {
    key: 'chat_whatsapp',
    label: 'WhatsApp Bot & Automated Dispatch',
    description: 'Punches, payslip downloads, and leaves approved directly via WhatsApp.',
    category: 'intelligence',
    tiered: true,
    options: ['none', 'limited', 'full'],
  },
  {
    key: 'custom_branding',
    label: 'White-Label Branding & Domains',
    description: 'Custom portal subdomain, company logo, and customized emails.',
    category: 'intelligence',
    tiered: false,
  },
  {
    key: 'api_access',
    label: 'Developer REST API & Webhooks',
    description: 'Programmatic API keys for ERP, Slack, and accounting integrations.',
    category: 'intelligence',
    tiered: false,
  },
];

const CATEGORIES = [
  { key: 'all', label: 'All 23 Modules', icon: Layers, color: 'text-zinc-600' },
  { key: 'core', label: 'Core Operations', icon: Users, color: 'text-emerald-600' },
  { key: 'payroll', label: 'Payroll & Tax', icon: DollarSign, color: 'text-amber-600' },
  { key: 'talent', label: 'Talent & Learning', icon: GraduationCap, color: 'text-purple-600' },
  { key: 'workflows', label: 'Workflows & Assets', icon: Sliders, color: 'text-sky-600' },
  { key: 'intelligence', label: 'AI & Enterprise', icon: Sparkles, color: 'text-indigo-600' },
];

export default function PlansPage() {
  const { addToast } = useToast();

  const [plans, setPlans] = useState<Record<string, PlanFeatureConfig>>({});
  const [loading, setLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedPlanKey, setSelectedPlanKey] = useState<string>('gold');
  const [applyToExisting, setApplyToExisting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [affectedCount, setAffectedCount] = useState(0);
  const [saving, setSaving] = useState(false);

  // Filters & Search
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadPlans = async () => {
    setLoading(true);
    try {
      const data = await plansService.getAllPlans();
      setPlans(data);
    } catch {
      addToast('Failed to load plans configuration', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const handleFeatureToggle = (planKey: string, featKey: string) => {
    setPlans((prev) => {
      const currentPlan = prev[planKey];
      if (!currentPlan) return prev;
      const currentFeatures = currentPlan.features || {};
      const currentVal = Boolean(currentFeatures[featKey]);
      return {
        ...prev,
        [planKey]: {
          ...currentPlan,
          features: {
            ...currentFeatures,
            [featKey]: !currentVal,
          },
        },
      };
    });
  };

  const handleTieredChange = (planKey: string, featKey: string, val: string) => {
    setPlans((prev) => {
      const currentPlan = prev[planKey];
      if (!currentPlan) return prev;
      const currentFeatures = currentPlan.features || {};
      return {
        ...prev,
        [planKey]: {
          ...currentPlan,
          features: {
            ...currentFeatures,
            [featKey]: val,
          },
        },
      };
    });
  };

  const handleFieldChange = (planKey: string, field: string, val: any) => {
    setPlans((prev) => {
      const currentPlan = prev[planKey];
      if (!currentPlan) return prev;
      return {
        ...prev,
        [planKey]: {
          ...currentPlan,
          [field]: val,
        },
      };
    });
  };

  const handlePreSave = async (planKey: string) => {
    setSelectedPlanKey(planKey);
    if (applyToExisting) {
      try {
        const { count } = await plansService.getAffectedCompaniesCount(planKey);
        setAffectedCount(count);
        setConfirmOpen(true);
      } catch {
        setAffectedCount(0);
        setConfirmOpen(true);
      }
    } else {
      executeSave(planKey, false);
    }
  };

  const executeSave = async (planKey: string, applyCascade: boolean) => {
    setSaving(true);
    try {
      const planData = plans[planKey];
      if (!planData) return;
      await plansService.updatePlan(planKey, {
        ...planData,
        applyToExisting: applyCascade,
      });
      addToast(
        `Plan '${planData.name}' updated successfully${
          applyCascade ? ` and applied to ${affectedCount} companies` : ''
        }!`,
        'success',
      );
      setConfirmOpen(false);
      loadPlans();
    } catch (err: any) {
      addToast(err.response?.data?.message || 'Failed to update plan', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Filter features
  const filteredFeatures = useMemo(() => {
    return ALL_FEATURES_LIST.filter((feat) => {
      const matchesCategory =
        activeCategory === 'all' || feat.category === activeCategory;
      const matchesSearch =
        !searchQuery.trim() ||
        feat.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
        feat.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
        feat.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <PageHeader
        eyebrow="TIER ARCHITECTURE & PRICING"
        title="Subscription Plans & Tiers"
        description="Configure pricing models, seat quotas, and granular module access across Silver, Gold, and Platinum tiers."
      />

      {/* BILLING CYCLE SELECTOR & METRICS HEADER */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-[#E7EAE6] shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#52B183]/10 text-[#3F9468] flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#14201C] uppercase tracking-wider">
              Billing Duration Mode
            </div>
            <div className="text-[11px] text-[#6B7770]">
              Toggle views between monthly fees and annual discounted billing.
            </div>
          </div>
        </div>

        {/* Toggle Switch */}
        <div className="inline-flex items-center bg-[#F8F9F7] p-1 rounded-xl border border-[#E7EAE6]">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              billingCycle === 'monthly'
                ? 'bg-white text-[#0F2D2A] shadow-xs'
                : 'text-[#6B7770] hover:text-[#14201C]'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('yearly')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
              billingCycle === 'yearly'
                ? 'bg-[#0F2D2A] text-white shadow-xs'
                : 'text-[#6B7770] hover:text-[#14201C]'
            }`}
          >
            <span>Annual</span>
            <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded-full bg-[#C9A24B] text-[#0F2D2A]">
              Save 17%
            </span>
          </button>
        </div>
      </div>

      {/* TOP 3 ATTRACTIVE PRICING CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {['silver', 'gold', 'platinum'].map((key) => {
          const plan = plans[key];
          if (!plan) {
            // Skeleton while loading
            return (
              <div
                key={key}
                className="rounded-3xl border border-[#E7EAE6] bg-white p-6 shadow-xs animate-pulse h-96 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="h-6 w-24 bg-gray-200 rounded-lg" />
                  <div className="h-10 w-36 bg-gray-200 rounded-xl" />
                  <div className="h-20 w-full bg-gray-100 rounded-2xl" />
                </div>
                <div className="h-11 w-full bg-gray-200 rounded-xl" />
              </div>
            );
          }

          const isGold = key === 'gold';
          const isPlatinum = key === 'platinum';
          const isSilver = key === 'silver';

          const displayPrice =
            billingCycle === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice;
          const effectiveMonthly =
            billingCycle === 'yearly'
              ? Math.round(plan.yearlyPrice / 12)
              : plan.monthlyPrice;

          return (
            <div
              key={key}
              className={`rounded-3xl relative flex flex-col justify-between transition-all duration-300 p-6 md:p-7 ${
                isGold
                  ? 'bg-gradient-to-b from-[#FFFDF8] via-white to-[#FDF8EE] border-2 border-[#C9A24B] shadow-xl ring-2 ring-[#C9A24B]/20 hover:shadow-2xl'
                  : isPlatinum
                    ? 'bg-gradient-to-b from-[#0F2D2A] via-[#143B35] to-[#0A1F1C] text-white border-2 border-[#2E6B60] shadow-xl hover:shadow-2xl'
                    : 'bg-white border border-[#E7EAE6] shadow-sm hover:border-emerald-300 hover:shadow-md'
              }`}
            >
              {/* Featured Badge */}
              {isGold && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[#C9A24B] to-[#B38526] text-white text-[10px] font-extrabold uppercase tracking-widest py-1 px-4 rounded-full shadow-md flex items-center gap-1.5 border border-white/30">
                  <Sparkles className="w-3.5 h-3.5 fill-white text-white" />
                  Most Popular • Scaled
                </div>
              )}

              {isPlatinum && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-emerald-600 to-teal-700 text-white text-[10px] font-extrabold uppercase tracking-widest py-1 px-4 rounded-full shadow-md flex items-center gap-1.5 border border-emerald-300/30">
                  <Crown className="w-3.5 h-3.5 text-[#C9A24B] fill-[#C9A24B]" />
                  Enterprise Tier
                </div>
              )}

              {isSilver && (
                <div className="absolute -top-3 left-6 bg-[#F8F9F7] text-[#6B7770] text-[10px] font-bold uppercase tracking-wider py-0.5 px-2.5 rounded-full border border-[#E7EAE6]">
                  Starter Fleet
                </div>
              )}

              <div className="space-y-5 pt-1">
                {/* Header Row */}
                <div className="flex items-center justify-between">
                  <div>
                    <h3
                      className={`text-2xl font-serif font-black tracking-tight ${
                        isPlatinum ? 'text-white' : 'text-[#14201C]'
                      }`}
                    >
                      {plan.name}
                    </h3>
                    <p
                      className={`text-xs mt-0.5 ${
                        isPlatinum ? 'text-white/70' : 'text-[#6B7770]'
                      }`}
                    >
                      {isSilver && 'Essential core for lean startups'}
                      {isGold && 'High-performance suite for scale-ups'}
                      {isPlatinum && 'Full enterprise control & custom SLAs'}
                    </p>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-xl font-bold border ${
                      isPlatinum
                        ? 'bg-white/10 text-emerald-300 border-white/15'
                        : isGold
                          ? 'bg-[#C9A24B]/15 text-[#916E1B] border-[#C9A24B]/30'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    {plan.activeCompaniesCount || 0} Companies
                  </span>
                </div>

                {/* Price Display */}
                <div className="pt-2">
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`text-4xl font-serif font-black tracking-tight ${
                        isPlatinum ? 'text-white' : 'text-[#14201C]'
                      }`}
                    >
                      ₹{displayPrice.toLocaleString('en-IN')}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        isPlatinum ? 'text-white/60' : 'text-[#6B7770]'
                      }`}
                    >
                      /{billingCycle === 'monthly' ? 'month' : 'year'}
                    </span>
                  </div>

                  {billingCycle === 'yearly' && (
                    <div
                      className={`text-xs mt-1 font-medium flex items-center gap-1.5 ${
                        isPlatinum ? 'text-emerald-300' : 'text-[#3A8A55]'
                      }`}
                    >
                      <Zap className="w-3.5 h-3.5" />
                      ₹{effectiveMonthly.toLocaleString('en-IN')}/mo effective (2 months free)
                    </div>
                  )}
                </div>

                {/* Quotas & Capacity Chips */}
                <div
                  className={`space-y-2.5 py-4 border-y text-xs ${
                    isPlatinum ? 'border-white/10' : 'border-[#E7EAE6]'
                  }`}
                >
                  {/* Employees */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex items-center gap-2 ${
                        isPlatinum ? 'text-white/80' : 'text-[#6B7770]'
                      }`}
                    >
                      <Users className="w-4 h-4 text-[#52B183]" />
                      Max Employees:
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-lg ${
                        isPlatinum
                          ? 'bg-white/10 text-white'
                          : 'bg-[#F8F9F7] text-[#14201C]'
                      }`}
                    >
                      {plan.employeeLimit === -1
                        ? 'Unlimited'
                        : `${plan.employeeLimit} Users`}
                    </span>
                  </div>

                  {/* Admins */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex items-center gap-2 ${
                        isPlatinum ? 'text-white/80' : 'text-[#6B7770]'
                      }`}
                    >
                      <Shield className="w-4 h-4 text-[#52B183]" />
                      Admin Seats:
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-lg ${
                        isPlatinum
                          ? 'bg-white/10 text-white'
                          : 'bg-[#F8F9F7] text-[#14201C]'
                      }`}
                    >
                      {plan.adminSeats === -1
                        ? 'Unlimited'
                        : `${plan.adminSeats || (isGold ? 5 : 2)} Admins`}
                    </span>
                  </div>

                  {/* Storage */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex items-center gap-2 ${
                        isPlatinum ? 'text-white/80' : 'text-[#6B7770]'
                      }`}
                    >
                      <HardDrive className="w-4 h-4 text-[#52B183]" />
                      Storage Quota:
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-lg ${
                        isPlatinum
                          ? 'bg-white/10 text-white'
                          : 'bg-[#F8F9F7] text-[#14201C]'
                      }`}
                    >
                      {plan.storageGB} GB Cloud
                    </span>
                  </div>

                  {/* Trial */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex items-center gap-2 ${
                        isPlatinum ? 'text-white/80' : 'text-[#6B7770]'
                      }`}
                    >
                      <Clock className="w-4 h-4 text-[#52B183]" />
                      Trial Duration:
                    </span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-lg ${
                        isPlatinum
                          ? 'bg-white/10 text-white'
                          : 'bg-[#F8F9F7] text-[#14201C]'
                      }`}
                    >
                      {plan.trialDays} Days
                    </span>
                  </div>
                </div>

                {/* Key Inclusions Bullet Points */}
                <div className="space-y-2 pt-1">
                  <div
                    className={`text-[11px] font-bold uppercase tracking-wider ${
                      isPlatinum ? 'text-[#C9A24B]' : 'text-[#6B7770]'
                    }`}
                  >
                    Included Capabilities
                  </div>

                  <div className="space-y-1.5 text-xs">
                    {isSilver && (
                      <>
                        <div className="flex items-center gap-2 text-[#14201C]">
                          <CheckCircle2 className="w-4 h-4 text-[#3A8A55] shrink-0" />
                          <span>Core HR, Attendance & Leave</span>
                        </div>
                        <div className="flex items-center gap-2 text-[#14201C]">
                          <CheckCircle2 className="w-4 h-4 text-[#3A8A55] shrink-0" />
                          <span>Basic Payroll & Payslips</span>
                        </div>
                        <div className="flex items-center gap-2 text-[#14201C]">
                          <CheckCircle2 className="w-4 h-4 text-[#3A8A55] shrink-0" />
                          <span>Flutter Mobile Employee App</span>
                        </div>
                        <div className="flex items-center gap-2 text-[#6B7770]">
                          <Lock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          <span>AI Copilot & WhatsApp Bot</span>
                        </div>
                      </>
                    )}

                    {isGold && (
                      <>
                        <div className="flex items-center gap-2 text-[#14201C]">
                          <CheckCircle2 className="w-4 h-4 text-[#C9A24B] shrink-0" />
                          <span className="font-semibold">Full Statutory Payroll Engine</span>
                        </div>
                        <div className="flex items-center gap-2 text-[#14201C]">
                          <CheckCircle2 className="w-4 h-4 text-[#C9A24B] shrink-0" />
                          <span>Performance Appraisals & OKRs</span>
                        </div>
                        <div className="flex items-center gap-2 text-[#14201C]">
                          <CheckCircle2 className="w-4 h-4 text-[#C9A24B] shrink-0" />
                          <span>Recruitment ATS & Expenses</span>
                        </div>
                        <div className="flex items-center gap-2 text-[#14201C]">
                          <CheckCircle2 className="w-4 h-4 text-[#C9A24B] shrink-0" />
                          <span>AI Copilot & WhatsApp (Limited)</span>
                        </div>
                      </>
                    )}

                    {isPlatinum && (
                      <>
                        <div className="flex items-center gap-2 text-white">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span className="font-semibold">Unlimited Everything</span>
                        </div>
                        <div className="flex items-center gap-2 text-white">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Custom Multi-Step Workflow Engine</span>
                        </div>
                        <div className="flex items-center gap-2 text-white">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>LMS Training Academy & White-label</span>
                        </div>
                        <div className="flex items-center gap-2 text-white">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span>Full AI Copilot & WhatsApp Bot</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-6 mt-4">
                <button
                  type="button"
                  onClick={() => handlePreSave(key)}
                  className={`w-full py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer ${
                    isPlatinum
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-[#0F2D2A] hover:brightness-110 font-extrabold'
                      : isGold
                        ? 'bg-gradient-to-r from-[#C9A24B] to-[#B38526] text-white hover:brightness-105'
                        : 'bg-[#0F2D2A] text-white hover:bg-[#16403A]'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  Save {plan.name} Tier
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* CASCADE POLICY TOGGLE BANNER */}
      <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent rounded-2xl border border-amber-200/80 p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <label className="flex items-start gap-3.5 cursor-pointer flex-1">
          <input
            type="checkbox"
            checked={applyToExisting}
            onChange={(e) => setApplyToExisting(e.target.checked)}
            className="w-4 h-4 mt-0.5 rounded text-[#3A8A55] focus:ring-[#3A8A55] cursor-pointer"
          />
          <div>
            <div className="text-xs font-bold text-[#14201C] flex items-center gap-2">
              <span>Cascade saved tier changes to all active companies on this plan</span>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                Live Policy Sync
              </span>
            </div>
            <p className="text-[11px] text-[#6B7770] mt-0.5 leading-relaxed">
              When checked, saving a tier immediately overrides module permissions and quota limits for all companies actively enrolled in that plan.
            </p>
          </div>
        </label>
      </div>

      {/* GRANULAR FEATURE MATRIX SECTION */}
      <div className="bg-white rounded-3xl border border-[#E7EAE6] shadow-sm overflow-hidden space-y-4">
        {/* Matrix Header */}
        <div className="p-6 md:p-8 border-b border-[#E7EAE6] flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-[#F8F9F7] via-white to-[#F8F9F7]">
          <div>
            <h3 className="text-xl font-serif font-black text-[#14201C] flex items-center gap-2">
              <span>Granular Feature & Module Matrix</span>
              <span className="text-xs font-bold font-sans px-2.5 py-0.5 rounded-full bg-[#52B183]/15 text-[#3F9468] border border-[#52B183]/30">
                23 Platform Modules
              </span>
            </h3>
            <p className="text-xs text-[#6B7770] mt-1">
              Toggle live access flags and configure multi-tiered capability options per subscription tier.
            </p>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#6B7770] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter modules by name or key..."
              className="w-full text-xs rounded-xl border border-[#E7EAE6] bg-white pl-10 pr-4 py-2.5 text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55]"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="px-6 md:px-8 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setActiveCategory(cat.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#0F2D2A] text-white shadow-xs'
                    : 'bg-[#F8F9F7] text-[#6B7770] hover:bg-[#E7EAE6] hover:text-[#14201C]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#C9A24B]' : cat.color}`} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Table View */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-y border-[#E7EAE6] text-[11px] font-bold text-[#6B7770] uppercase tracking-wider bg-[#F8F9F7]/70">
                <th className="py-4 px-6 md:px-8 w-[40%]">Feature / Capability Module</th>
                <th className="py-4 px-6 text-center w-[20%]">Silver Tier</th>
                <th className="py-4 px-6 text-center w-[20%] bg-[#C9A24B]/5 border-x border-[#C9A24B]/20">
                  <div className="flex items-center justify-center gap-1.5 text-[#916E1B]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Gold Tier</span>
                  </div>
                </th>
                <th className="py-4 px-6 text-center w-[20%] bg-[#0F2D2A]/5">
                  <div className="flex items-center justify-center gap-1.5 text-[#0F2D2A]">
                    <Crown className="w-3.5 h-3.5 text-[#C9A24B]" />
                    <span>Platinum Tier</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EAE6]">
              {filteredFeatures.map((feat) => (
                <tr key={feat.key} className="hover:bg-[#F8F9F7]/80 transition-colors">
                  <td className="py-4 px-6 md:px-8">
                    <div className="font-bold text-[#14201C] text-[13px]">{feat.label}</div>
                    <div className="text-[11px] text-[#6B7770] mt-0.5 leading-relaxed">
                      {feat.description}
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-zinc-400">
                      key: {feat.key}
                    </div>
                  </td>

                  {/* 3 Tier Columns */}
                  {['silver', 'gold', 'platinum'].map((pKey) => {
                    const plan = plans[pKey];
                    const val = plan?.features?.[feat.key];

                    const isGold = pKey === 'gold';
                    const isPlatinum = pKey === 'platinum';

                    return (
                      <td
                        key={pKey}
                        className={`py-4 px-6 text-center ${
                          isGold
                            ? 'bg-[#C9A24B]/5 border-x border-[#C9A24B]/15'
                            : isPlatinum
                              ? 'bg-[#0F2D2A]/5'
                              : ''
                        }`}
                      >
                        {feat.tiered ? (
                          <div className="inline-flex items-center justify-center">
                            <select
                              value={String(val || 'none')}
                              onChange={(e) =>
                                handleTieredChange(pKey, feat.key, e.target.value)
                              }
                              className={`text-xs font-bold rounded-xl border px-3 py-1.5 uppercase transition-all shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#3A8A55] ${
                                val === 'full' || val === 'custom'
                                  ? 'bg-purple-50 text-purple-800 border-purple-200'
                                  : val === 'advanced'
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : val === 'basic' || val === 'limited'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : 'bg-zinc-100 text-zinc-500 border-zinc-200'
                              }`}
                            >
                              {feat.options?.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleFeatureToggle(pKey, feat.key)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shadow-xs cursor-pointer ${
                              val
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 hover:scale-105'
                                : 'bg-zinc-100 text-zinc-400 border border-zinc-200 hover:bg-zinc-200 hover:text-zinc-600'
                            }`}
                          >
                            {val ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />
                                <span>Included</span>
                              </>
                            ) : (
                              <>
                                <X className="w-3.5 h-3.5 text-zinc-400 stroke-[2.5]" />
                                <span>Locked</span>
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CONFIRM DIALOG FOR CASCADE */}
      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => executeSave(selectedPlanKey, true)}
        title={`Apply changes to ${affectedCount} active companies?`}
        description={`You are about to overwrite module permissions and quotas for ${affectedCount} active company workspace(s) enrolled in the ${selectedPlanKey.toUpperCase()} tier. This policy takes effect immediately.`}
        confirmLabel="Apply & Sync All Companies"
        variant="warning"
        isLoading={saving}
      />
    </div>
  );
}
