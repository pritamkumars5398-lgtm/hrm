import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  Building2,
  User,
  CreditCard,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  AlertTriangle,
  Loader2,
  Check,
  Shield,
  Send,
  Globe,
  MapPin,
  Layers,
  Sparkles,
} from 'lucide-react';
import PageHeader from '../components/shared/PageHeader';
import PlanBadge from '../components/shared/PlanBadge';
import {
  superAdminCompaniesService,
  type CreateCompanyPayload,
} from '../services/companiesService';
import { formatINR } from '../utils/formatters';

interface WizardFormData {
  // Step 1: Company details
  name: string;
  slug: string;
  industry: string;
  size: string;
  country: string;
  state: string;
  city: string;
  gstNumber: string;
  website: string;
  logo: string;

  // Step 2: Admin details
  adminName: string;
  adminEmail: string;
  adminPhone: string;
  sendInviteEmail: boolean;

  // Step 3: Subscription & Plan
  planKey: string;
  billingCycle: string;
  isTrial: boolean;
  trialDays: number;
  discount: number;
  amount: number;
}

const INITIAL_FORM: WizardFormData = {
  name: '',
  slug: '',
  industry: 'Technology',
  size: '11-50',
  country: 'India',
  state: 'Karnataka',
  city: 'Bengaluru',
  gstNumber: '',
  website: '',
  logo: '',

  adminName: '',
  adminEmail: '',
  adminPhone: '+91',
  sendInviteEmail: true,

  planKey: 'gold',
  billingCycle: 'monthly',
  isTrial: false,
  trialDays: 14,
  discount: 0,
  amount: 2999,
};

const PLANS = [
  {
    key: 'silver',
    name: 'Silver Plan',
    price: 999,
    cycle: 'month',
    employees: 25,
    storage: 5,
    tag: 'Starter Fleet',
    highlights: ['Core HR & Attendance', 'Leave Management', 'Standard Reports', '5 GB Storage'],
  },
  {
    key: 'gold',
    name: 'Gold Plan',
    price: 2999,
    cycle: 'month',
    employees: 100,
    storage: 25,
    tag: 'Most Popular',
    popular: true,
    highlights: ['All Silver Features', 'Payroll & Compliance', 'Custom Approval Workflows', '25 GB Storage'],
  },
  {
    key: 'platinum',
    name: 'Platinum Plan',
    price: 7999,
    cycle: 'month',
    employees: 500,
    storage: 100,
    tag: 'Enterprise Scale',
    highlights: ['All Gold Features', 'AI Copilot Suite', 'Dedicated Account Manager', '100 GB Storage'],
  },
];

export default function CompanyWizardPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEditMode = Boolean(id);

  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<WizardFormData>(INITIAL_FORM);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Live validation checks
  const [slugChecking, setSlugChecking] = useState(false);
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [slugError, setSlugError] = useState<string | null>(null);

  const [emailChecking, setEmailChecking] = useState(false);
  const [emailAvailable, setEmailAvailable] = useState<boolean | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  // Load existing company if in edit mode
  useEffect(() => {
    if (isEditMode && id) {
      setIsLoadingDetail(true);
      superAdminCompaniesService
        .getDetail(id)
        .then((res) => {
          const org = res.organization;
          const sub = res.subscription;
          setFormData({
            name: org.name || '',
            slug: org.slug || '',
            industry: org.industry || 'Technology',
            size: org.size || '11-50',
            country: org.country || 'India',
            state: org.state || '',
            city: org.city || '',
            gstNumber: org.gstNumber || '',
            website: org.website || '',
            logo: org.logo || '',
            adminName: org.adminName || '',
            adminEmail: org.adminEmail || '',
            adminPhone: org.adminPhone || '',
            sendInviteEmail: false,
            planKey: sub?.planKey || org.plan || 'silver',
            billingCycle: sub?.billingCycle || 'monthly',
            isTrial: sub?.state === 'trial',
            trialDays: 14,
            discount: sub?.discount || 0,
            amount: sub?.amount || 2999,
          });
        })
        .catch((err) => {
          setError(err?.response?.data?.message || 'Failed to load company details for editing.');
        })
        .finally(() => {
          setIsLoadingDetail(false);
        });
    }
  }, [isEditMode, id]);

  // Auto-generate slug from company name
  const handleNameChange = (name: string) => {
    const updated = { ...formData, name };
    if (!isEditMode && (!formData.slug || formData.slug === slugify(formData.name))) {
      const generatedSlug = slugify(name);
      updated.slug = generatedSlug;
      checkSlugDebounced(generatedSlug);
    }
    setFormData(updated);
  };

  const slugify = (text: string) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  // Check slug availability with debounce
  const checkSlugDebounced = useCallback((slug: string) => {
    if (!slug || slug.length < 2 || isEditMode) {
      setSlugAvailable(null);
      setSlugError(null);
      return;
    }
    setSlugChecking(true);
    setSlugError(null);
    superAdminCompaniesService
      .checkSlug(slug)
      .then((res) => {
        setSlugAvailable(res.available);
        if (!res.available) setSlugError('This slug is already reserved by another organization.');
      })
      .catch(() => {
        setSlugAvailable(null);
      })
      .finally(() => {
        setSlugChecking(false);
      });
  }, [isEditMode]);

  // Check email availability with debounce
  const checkEmailDebounced = useCallback((email: string) => {
    if (!email || !email.includes('@') || isEditMode) {
      setEmailAvailable(null);
      setEmailError(null);
      return;
    }
    setEmailChecking(true);
    setEmailError(null);
    superAdminCompaniesService
      .checkEmail(email)
      .then((res) => {
        setEmailAvailable(res.available);
        if (!res.available) setEmailError('This email is already in use by another user.');
      })
      .catch(() => {
        setEmailAvailable(null);
      })
      .finally(() => {
        setEmailChecking(false);
      });
  }, [isEditMode]);

  const updateField = (field: keyof WizardFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Step validation
  const validateStep = (step: number): boolean => {
    setError(null);
    if (step === 1) {
      if (!formData.name.trim()) {
        setError('Please enter the official company name.');
        return false;
      }
      if (!formData.slug.trim()) {
        setError('Please enter a unique URL workspace slug.');
        return false;
      }
      if (slugAvailable === false) {
        setError('The workspace slug is already taken. Please choose another.');
        return false;
      }
      if (formData.gstNumber && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(formData.gstNumber)) {
        setError('Invalid GSTIN format. Expected standard 15-character Indian GST format (e.g. 29ABCDE1234F1Z5).');
        return false;
      }
      return true;
    }

    if (step === 2) {
      if (!formData.adminName.trim()) {
        setError('Please enter the initial HR administrator name.');
        return false;
      }
      if (!formData.adminEmail.trim() || !formData.adminEmail.includes('@')) {
        setError('Please enter a valid administrator email address.');
        return false;
      }
      if (emailAvailable === false) {
        setError('This administrator email is already registered.');
        return false;
      }
      return true;
    }

    if (step === 3) {
      if (!formData.planKey) {
        setError('Please select a subscription plan tier.');
        return false;
      }
      return true;
    }

    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 4));
    }
  };

  const handlePrev = () => {
    setError(null);
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  // Final submission
  const handleSubmit = async () => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;

    setIsSubmitting(true);
    setError(null);

    try {
      if (isEditMode && id) {
        await superAdminCompaniesService.update(id, {
          name: formData.name,
          industry: formData.industry,
          size: formData.size,
          country: formData.country,
          state: formData.state,
          city: formData.city,
          gstNumber: formData.gstNumber,
          website: formData.website,
          logo: formData.logo,
          adminName: formData.adminName,
          adminPhone: formData.adminPhone,
          planKey: formData.planKey,
        });
        navigate(`/superadmin/companies/${id}`);
      } else {
        const payload: CreateCompanyPayload = {
          name: formData.name.trim(),
          slug: formData.slug.trim(),
          industry: formData.industry,
          size: formData.size,
          country: formData.country,
          state: formData.state,
          city: formData.city,
          gstNumber: formData.gstNumber || undefined,
          website: formData.website || undefined,
          logo: formData.logo || undefined,
          adminName: formData.adminName.trim(),
          adminEmail: formData.adminEmail.trim(),
          adminPhone: formData.adminPhone.trim() || undefined,
          sendInviteEmail: formData.sendInviteEmail,
          planKey: formData.planKey,
          billingCycle: formData.billingCycle,
          isTrial: formData.isTrial,
          trialDays: formData.trialDays,
          discount: Number(formData.discount) || 0,
          amount: Number(formData.amount) || 0,
        };

        const result = await superAdminCompaniesService.create(payload);
        navigate(`/superadmin/companies/${result.organization.id}`);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to provision company workspace.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingDetail) {
    return (
      <div className="p-12 text-center text-sm text-[#6B7770] flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-[#3A8A55]" />
        <span>Loading company specifications...</span>
      </div>
    );
  }

  const steps = [
    { number: 1, label: 'Company Details', icon: Building2 },
    { number: 2, label: 'Admin Account', icon: User },
    { number: 3, label: 'Plan & Billing', icon: CreditCard },
    { number: 4, label: 'Review & Launch', icon: CheckCircle2 },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* 1. PAGE HEADER */}
      <PageHeader
        eyebrow="ONBOARDING WIZARD"
        title={isEditMode ? `Edit Company: ${formData.name || 'Workspace'}` : 'Provision New Company'}
        breadcrumbs={[
          { label: 'Platform', href: '/superadmin' },
          { label: 'Companies', href: '/superadmin/companies' },
          { label: isEditMode ? 'Edit' : 'New Company' },
        ]}
        description={
          isEditMode
            ? 'Update company organizational specifications, contact info, and plan tier.'
            : 'Provision a complete tenant workspace, HR administrator account, and initial subscription in a single atomic step.'
        }
      />

      {/* 2. STEPPER PROGRESS BAR */}
      <div className="bg-white rounded-2xl border border-[#E7EAE6] p-4 shadow-sm">
        <div className="grid grid-cols-4 gap-2">
          {steps.map((st) => {
            const Icon = st.icon;
            const isCompleted = currentStep > st.number;
            const isCurrent = currentStep === st.number;

            return (
              <button
                key={st.number}
                type="button"
                onClick={() => {
                  if (st.number < currentStep) setCurrentStep(st.number);
                }}
                disabled={st.number > currentStep}
                className={`flex items-center gap-2.5 p-2 rounded-xl text-left transition-all ${
                  isCurrent
                    ? 'bg-emerald-50 border border-emerald-200 text-[#3A8A55]'
                    : isCompleted
                    ? 'text-[#14201C] hover:bg-[#F8F9F7] cursor-pointer'
                    : 'text-[#6B7770]/60 opacity-60 cursor-not-allowed'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-bold text-xs ${
                    isCurrent
                      ? 'bg-[#3A8A55] text-white shadow-xs'
                      : isCompleted
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-[#F8F9F7] text-[#6B7770]'
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5" /> : st.number}
                </div>
                <div className="min-w-0 hidden sm:block">
                  <div className="text-xs font-bold truncate">{st.label}</div>
                  <div className="text-[10px] text-[#6B7770] truncate">
                    {isCompleted ? 'Completed' : isCurrent ? 'In progress' : 'Pending'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ERROR NOTICE */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* 3. STEP CONTENT CARD */}
      <div className="bg-white rounded-3xl border border-[#E7EAE6] p-6 sm:p-8 shadow-sm">
        {/* ── STEP 1: COMPANY DETAILS ── */}
        {currentStep === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-[#14201C]">
                Company Profile & Workspace
              </h2>
              <p className="text-xs text-[#6B7770] mt-0.5">
                Enter the primary organizational identity and unique domain slug.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Company Name */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  Company Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Alderway Technologies Pvt Ltd"
                  className="w-full h-10 px-3.5 rounded-xl border border-[#E7EAE6] text-sm text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30 focus:border-[#3A8A55]"
                />
              </div>

              {/* Slug with live availability check */}
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider">
                    Workspace Slug <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] text-[#6B7770]">URL: app.keystonehrm.com/<strong>{formData.slug || 'slug'}</strong></span>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    required
                    disabled={isEditMode}
                    value={formData.slug}
                    onChange={(e) => {
                      const newSlug = slugify(e.target.value);
                      updateField('slug', newSlug);
                      checkSlugDebounced(newSlug);
                    }}
                    placeholder="alderway-technologies"
                    className={`w-full h-10 px-3.5 pr-10 font-mono text-xs rounded-xl border ${
                      slugAvailable === false
                        ? 'border-rose-400 bg-rose-50/30'
                        : slugAvailable === true
                        ? 'border-emerald-400 bg-emerald-50/30'
                        : 'border-[#E7EAE6]'
                    } text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30`}
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {slugChecking ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#6B7770]" />
                    ) : slugAvailable === true ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : slugAvailable === false ? (
                      <AlertTriangle className="w-4 h-4 text-rose-500" />
                    ) : null}
                  </div>
                </div>
                {slugError && <p className="text-[11px] text-rose-600 mt-1">{slugError}</p>}
              </div>

              {/* Industry */}
              <div>
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  Industry
                </label>
                <select
                  value={formData.industry}
                  onChange={(e) => updateField('industry', e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E7EAE6] text-xs font-medium text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30"
                >
                  <option value="Technology">Technology & Software</option>
                  <option value="Healthcare">Healthcare & Life Sciences</option>
                  <option value="Finance">Financial Services & Banking</option>
                  <option value="Manufacturing">Manufacturing & Heavy Industry</option>
                  <option value="Retail">Retail & E-Commerce</option>
                  <option value="Consulting">Consulting & Professional Services</option>
                  <option value="Education">Education & EdTech</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Company Size */}
              <div>
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  Company Headcount Size
                </label>
                <select
                  value={formData.size}
                  onChange={(e) => updateField('size', e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E7EAE6] text-xs font-medium text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30"
                >
                  <option value="1-10">1-10 employees</option>
                  <option value="11-50">11-50 employees</option>
                  <option value="51-200">51-200 employees</option>
                  <option value="201-500">201-500 employees</option>
                  <option value="500+">500+ enterprise</option>
                </select>
              </div>

              {/* City & State */}
              <div>
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => updateField('city', e.target.value)}
                  placeholder="e.g. Bengaluru"
                  className="w-full h-10 px-3.5 rounded-xl border border-[#E7EAE6] text-xs text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  State / Province
                </label>
                <input
                  type="text"
                  value={formData.state}
                  onChange={(e) => updateField('state', e.target.value)}
                  placeholder="e.g. Karnataka"
                  className="w-full h-10 px-3.5 rounded-xl border border-[#E7EAE6] text-xs text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30"
                />
              </div>

              {/* GST Number */}
              <div>
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  GST Number (GSTIN)
                </label>
                <input
                  type="text"
                  value={formData.gstNumber}
                  onChange={(e) => updateField('gstNumber', e.target.value.toUpperCase())}
                  placeholder="29ABCDE1234F1Z5"
                  className="w-full h-10 px-3.5 font-mono text-xs rounded-xl border border-[#E7EAE6] text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30"
                />
              </div>

              {/* Website */}
              <div>
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  Website URL
                </label>
                <input
                  type="url"
                  value={formData.website}
                  onChange={(e) => updateField('website', e.target.value)}
                  placeholder="https://example.com"
                  className="w-full h-10 px-3.5 text-xs rounded-xl border border-[#E7EAE6] text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30"
                />
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 2: ADMIN ACCOUNT ── */}
        {currentStep === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-[#14201C]">
                Initial HR Administrator
              </h2>
              <p className="text-xs text-[#6B7770] mt-0.5">
                The primary contact who will own and manage the tenant company workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Admin Name */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.adminName}
                  onChange={(e) => updateField('adminName', e.target.value)}
                  placeholder="e.g. Sarah Jenkins"
                  className="w-full h-10 px-3.5 rounded-xl border border-[#E7EAE6] text-sm text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30"
                />
              </div>

              {/* Admin Email with live availability check */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  Work Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    disabled={isEditMode}
                    value={formData.adminEmail}
                    onChange={(e) => {
                      const email = e.target.value;
                      updateField('adminEmail', email);
                      checkEmailDebounced(email);
                    }}
                    placeholder="sarah@alderway.com"
                    className={`w-full h-10 px-3.5 pr-10 text-xs rounded-xl border ${
                      emailAvailable === false
                        ? 'border-rose-400 bg-rose-50/30'
                        : emailAvailable === true
                        ? 'border-emerald-400 bg-emerald-50/30'
                        : 'border-[#E7EAE6]'
                    } text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30`}
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {emailChecking ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#6B7770]" />
                    ) : emailAvailable === true ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : emailAvailable === false ? (
                      <AlertTriangle className="w-4 h-4 text-rose-500" />
                    ) : null}
                  </div>
                </div>
                {emailError && <p className="text-[11px] text-rose-600 mt-1">{emailError}</p>}
              </div>

              {/* Admin Phone (E.164) */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  Phone Number (with Country Code)
                </label>
                <input
                  type="text"
                  value={formData.adminPhone}
                  onChange={(e) => updateField('adminPhone', e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-10 px-3.5 font-mono text-xs rounded-xl border border-[#E7EAE6] text-[#14201C] focus:outline-none focus:ring-2 focus:ring-[#3A8A55]/30"
                />
              </div>

              {/* Option to send welcome / invite email */}
              {!isEditMode && (
                <div className="sm:col-span-2 pt-2">
                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-emerald-100 bg-emerald-50/50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.sendInviteEmail}
                      onChange={(e) => updateField('sendInviteEmail', e.target.checked)}
                      className="mt-0.5 rounded text-[#3A8A55] focus:ring-[#3A8A55]"
                    />
                    <div>
                      <div className="text-xs font-bold text-[#14201C]">
                        Send invite email with set-password link
                      </div>
                      <div className="text-[11px] text-[#6B7770] mt-0.5 leading-relaxed">
                        A secure activation link will be dispatched to the admin. Passwords are never sent or stored in plaintext. (Logs in mock mode if email service key is not configured.)
                      </div>
                    </div>
                  </label>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── STEP 3: PLAN & SUBSCRIPTION ── */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold text-[#14201C]">
                Select Plan & Billing Terms
              </h2>
              <p className="text-xs text-[#6B7770] mt-0.5">
                Choose the pricing tier, billing cadence, and trial duration.
              </p>
            </div>

            {/* Plan Tier Selection Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {PLANS.map((plan) => {
                const isSelected = formData.planKey === plan.key;
                return (
                  <div
                    key={plan.key}
                    onClick={() => {
                      updateField('planKey', plan.key);
                      updateField('amount', plan.price);
                    }}
                    className={`rounded-2xl p-5 border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-[#3A8A55] bg-emerald-50/30 shadow-md ring-2 ring-[#3A8A55]/20'
                        : 'border-[#E7EAE6] bg-white hover:border-[#3A8A55]/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100/80 text-emerald-800">
                          {plan.tag}
                        </span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-[#3A8A55]" />}
                      </div>

                      <h3 className="font-display text-lg font-bold text-[#14201C]">
                        {plan.name}
                      </h3>

                      <div className="mt-2 flex items-baseline gap-1">
                        <span className="font-display text-2xl font-extrabold text-[#14201C]">
                          {formatINR(plan.price)}
                        </span>
                        <span className="text-xs text-[#6B7770]">/{plan.cycle}</span>
                      </div>

                      <div className="mt-3 text-xs text-[#6B7770] space-y-1">
                        <div>Max {plan.employees} Employees</div>
                        <div>{plan.storage} GB File Storage</div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#E7EAE6] space-y-1.5">
                        {plan.highlights.map((h, i) => (
                          <div key={i} className="text-[11px] text-[#14201C] flex items-center gap-1.5">
                            <Check className="w-3 h-3 text-[#3A8A55] shrink-0" />
                            <span>{h}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5">
                      <button
                        type="button"
                        className={`w-full py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                          isSelected
                            ? 'bg-[#3A8A55] text-white shadow-xs'
                            : 'bg-[#F8F9F7] text-[#14201C] border border-[#E7EAE6]'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Billing Cadence & Trial Toggle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E7EAE6]">
              <div>
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  Billing Cycle
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => updateField('billingCycle', 'monthly')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      formData.billingCycle === 'monthly'
                        ? 'border-[#3A8A55] bg-emerald-50 text-[#3A8A55]'
                        : 'border-[#E7EAE6] text-[#6B7770]'
                    }`}
                  >
                    Monthly (₹/mo)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField('billingCycle', 'annual')}
                    className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      formData.billingCycle === 'annual'
                        ? 'border-[#3A8A55] bg-emerald-50 text-[#3A8A55]'
                        : 'border-[#E7EAE6] text-[#6B7770]'
                    }`}
                  >
                    Annual (10% off)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#14201C] uppercase tracking-wider mb-1.5">
                  Subscription Mode
                </label>
                <div className="flex items-center gap-3 h-10 px-3 rounded-xl border border-[#E7EAE6] bg-[#F8F9F7]">
                  <input
                    type="checkbox"
                    id="trialToggle"
                    checked={formData.isTrial}
                    onChange={(e) => updateField('isTrial', e.target.checked)}
                    className="rounded text-[#3A8A55] focus:ring-[#3A8A55]"
                  />
                  <label htmlFor="trialToggle" className="text-xs font-medium text-[#14201C] cursor-pointer">
                    Start on Free 14-day Trial (No payment upfront)
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 4: REVIEW & CREATE ── */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold text-[#14201C]">
                Review Configuration & Provision
              </h2>
              <p className="text-xs text-[#6B7770] mt-0.5">
                Verify the tenant organization specifications before creating the workspace.
              </p>
            </div>

            <div className="divide-y divide-[#E7EAE6] border border-[#E7EAE6] rounded-2xl overflow-hidden">
              {/* Company Summary */}
              <div className="p-4 bg-[#F8F9F7]/50 flex items-start justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770]">Company Workspace</div>
                  <div className="font-display text-lg font-bold text-[#14201C] mt-0.5">{formData.name}</div>
                  <div className="text-xs text-[#6B7770] font-mono mt-0.5">Slug: /{formData.slug}</div>
                  <div className="text-xs text-[#6B7770] mt-1">
                    {formData.industry} • {formData.size} • {formData.city || 'India'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="text-xs font-semibold text-[#3A8A55] hover:underline"
                >
                  Edit
                </button>
              </div>

              {/* Admin Summary */}
              <div className="p-4 bg-[#F8F9F7]/50 flex items-start justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770]">HR Administrator</div>
                  <div className="text-sm font-bold text-[#14201C] mt-0.5">{formData.adminName}</div>
                  <div className="text-xs text-[#6B7770] mt-0.5">{formData.adminEmail}</div>
                  {formData.adminPhone && <div className="text-xs text-[#6B7770]">{formData.adminPhone}</div>}
                  <div className="text-[11px] text-emerald-700 font-semibold mt-1">
                    {formData.sendInviteEmail ? '✓ Invite email will be dispatched' : '— No invite email'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="text-xs font-semibold text-[#3A8A55] hover:underline"
                >
                  Edit
                </button>
              </div>

              {/* Plan Summary */}
              <div className="p-4 bg-[#F8F9F7]/50 flex items-start justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B7770]">Plan & Billing</div>
                  <div className="flex items-center gap-2 mt-1">
                    <PlanBadge plan={formData.planKey} />
                    <span className="text-xs font-semibold text-[#14201C] capitalize">
                      ({formData.billingCycle})
                    </span>
                  </div>
                  <div className="text-xs text-[#6B7770] mt-1">
                    Amount: {formatINR(formData.amount)} / {formData.billingCycle === 'annual' ? 'yr' : 'mo'}
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-700 mt-1">
                    {formData.isTrial ? '✓ 14-day free trial active' : '✓ Full subscription starting immediately'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="text-xs font-semibold text-[#3A8A55] hover:underline"
                >
                  Edit
                </button>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-xs text-emerald-900 leading-relaxed">
              <strong>Atomic Provisioning Guarantee:</strong> Clicking below will provision the organization, create the admin membership, seed initial modules, and register the subscription in a single atomic transaction.
            </div>
          </div>
        )}

        {/* ── NAVIGATION BUTTONS ── */}
        <div className="flex items-center justify-between pt-6 mt-6 border-t border-[#E7EAE6]">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={handlePrev}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E7EAE6] text-xs font-semibold text-[#14201C] hover:bg-[#F8F9F7] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <Link
              to="/superadmin/companies"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E7EAE6] text-xs font-semibold text-[#6B7770] hover:text-[#14201C] transition-colors"
            >
              Cancel
            </Link>
          )}

          {currentStep < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[#52B183] to-[#3A8A55] hover:from-[#439c71] hover:to-[#327749] text-white text-xs font-semibold shadow-md transition-all cursor-pointer"
            >
              <span>Continue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmit}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#3A8A55] hover:bg-[#327749] active:bg-[#28603b] text-white text-xs font-bold shadow-md transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Provisioning Workspace...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>{isEditMode ? 'Save Changes' : 'Create Company Workspace'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
